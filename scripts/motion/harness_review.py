"""Harness² local: refine the review plan, with real browser evidence and no model calls.

The editable surface is the review plan, never application code. Deterministic
proposals exercise upstream Propose–Probe–Compose; they do not judge originality.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import re
import subprocess
import threading
from datetime import datetime, timezone

from harness2.core import tree
from harness2.core.proposer import Proposer, Reply
from harness2.core.schedule import run_domain
from harness2.core.spec import BenchPrompts, BenchSpec, ChannelSpec
from harness2.substrate.opencode import OpencodeSubstrate

PROJECT = Path(__file__).resolve().parents[2]
# Store machine-readable guidance on an upstream-supported editable component.
PLAN = 'tool_descriptions/tool_guidance.md'
GROUPS = ('smoke', 'motion', 'functional')


class MotionAdapter:
    def __init__(self, root: Path):
        self.root = root
        self.substrate = OpencodeSubstrate()
        channel = ChannelSpec('opencode', 'local/deterministic')
        self.spec = BenchSpec(
            name='mackenna-motion', runs_root=root / 'runs',
            install_mode='workspace_config', allow_subagents=False,
            prompts=BenchPrompts(work='Revisar la navegación y el movimiento del himnario con evidencia de navegador.'),
            channels={'proposer': channel, 'selector': channel},
        )
        self.lock = threading.Lock()
        self.executions = []
        base = {name: '' for name in self.substrate.surface().always_on}
        base['systemprompt.md'] = 'Revisar con Playwright y conservar capturas, videos y resultados.\n'
        base[PLAN] = json.dumps({'groups': ['smoke']})
        tree.write_tree(self.substrate.surface(), base, self.base_harness(), stubs=False)

    def tasks(self, split='all'):
        return ['review-motion']

    def domain_of(self, task_id):
        return 'mobile-ui'

    def task_prompt(self, task_id):
        return 'Revisar el movimiento del Himnario Mackenna sin perder navegación, lectura ni accesibilidad.'

    def task_files(self, task_id):
        # Do not expose the repository, credentials or hymn source to the proposer.
        return None

    def base_harness(self):
        return self.root / 'base'

    def validate_tree(self, candidate):
        groups = json.loads(candidate[PLAN])['groups']
        if not isinstance(groups, list) or 'smoke' not in groups or set(groups) - set(GROUPS):
            raise ValueError('El plan debe incluir smoke y solo grupos conocidos.')

    def execute(self, task_id, harness_dir, run_id, *, timeout=None):
        groups = json.loads(((harness_dir or self.base_harness()) / PLAN).read_text())['groups']
        output = self.root / 'executions' / run_id
        output.mkdir(parents=True, exist_ok=True)
        # Upstream probes may run on threads. Serialize browsers and server startup.
        with self.lock:
            print(f"  Navegador: {run_id} ({', '.join(groups)})", flush=True)
            process = subprocess.run(
                [str(PROJECT / 'node_modules/.bin/playwright'), 'test', '--grep', '|'.join(f'{g}:' for g in groups)],
                cwd=PROJECT, env={**os.environ, 'MOTION_OUTPUT': str(output)},
                capture_output=True, text=True, timeout=timeout or 180,
            )
        (output / 'browser.log').write_text(process.stdout + process.stderr)
        report_path = output / 'results.json'
        if not report_path.is_file():
            raise RuntimeError(f'No se generó evidencia. Consulta {output / "browser.log"}')
        stats = json.loads(report_path.read_text())['stats']
        summary = {
            'groups': groups, 'passed': stats['expected'], 'failed': stats['unexpected'],
            'skipped': stats['skipped'], 'flaky': stats['flaky'], 'exitCode': process.returncode,
            'htmlReport': str(output / 'report/index.html'),
            'visualJudgment': 'Pendiente de revisión humana; estas pruebas no miden originalidad.',
        }
        (output / 'summary.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2))
        (output / 'trajectory.md').write_text(
            '[ACTION] Ejecutar Playwright en Chromium y WebKit móviles.\n[OBSERVATION]\n' + json.dumps(summary, ensure_ascii=False)
        )
        self.executions.append(summary)
        return output

    def delivered(self, run_dir):
        summary = json.loads((run_dir / 'summary.json').read_text())
        return summary['exitCode'] == 0 and summary['passed'] > 0 and not any(summary[key] for key in ('failed', 'skipped', 'flaky'))

    def trajectory(self, run_dir, *, obs_trunc):
        return (run_dir / 'trajectory.md').read_text()[:obs_trunc]

    def deliverable_text(self, run_dir):
        return (run_dir / 'summary.json').read_text()

    def deliverable_files(self, run_dir):
        return {'summary.json': self.deliverable_text(run_dir)}


class LocalReviewProposer(Proposer):
    def call(self, mission, context_dir, label, **kwargs):
        context = Path(context_dir)
        workspace = None
        if label.startswith('select.'):
            candidates = []
            for path in sorted((context / 'candidates').glob('*.md')):
                summary = json.loads(re.search(r'\{.*\}', path.read_text(), re.S).group())
                if summary['exitCode'] == 0 and summary['passed'] and not any(summary[key] for key in ('failed', 'skipped', 'flaky')):
                    candidates.append((len(summary['groups']), summary['passed'], path.stem))
            if not candidates:
                raise ValueError('Ningún candidato tiene evidencia válida.')
            chosen = max(candidates)[2]
            text = f'<why>Cobertura comprobada sin fallos. La estética requiere revisión humana.</why>\n```choice\n{chosen}\n```'
        elif label.startswith('experience.'):
            # Do not fabricate a learned lesson: retain the actual adoption evidence.
            text = 'NO_ENTRY'
        else:
            workspace = context / 'harness'
            groups = ['smoke', 'motion'] if label.startswith('inv') else ['smoke', 'functional'] if label.startswith('dom') else list(GROUPS)
            (workspace / PLAN).write_text(json.dumps({'groups': groups}) + '\n')
            text = '<notes>Plan local predefinido; ampliar cobertura con evidencia real, sin modificar la aplicación.</notes>'
        reply = Reply(label=label, text=text, ok=True, attempts=1, workspace=workspace)
        self._calls.append(reply)
        return reply


def main():
    # Fresh output prevents stale evidence after source edits. Upstream still keeps
    # all base/probe/composition/adoption artifacts inside this run.
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    root = PROJECT / '.harness2/runs/motion' / stamp
    adapter = MotionAdapter(root)
    result = run_domain(
        'mobile-ui', adapter.tasks(), 1, adapter=adapter,
        prop=LocalReviewProposer(adapter.spec.channels['proposer']),
        runs_root=adapter.spec.runs_root, library_root=root / 'library', modes=('seq',),
    )
    result['executions'] = adapter.executions
    result['mode'] = 'local deterministic; no models, no subagents'
    (root / 'review.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    adopted = [entry for entry in adapter.executions if set(entry['groups']) == set(GROUPS) and entry['exitCode'] == 0 and entry['passed'] > 0 and not any(entry[key] for key in ('failed', 'skipped', 'flaky'))]
    success = result['failed'] == 0 and bool(adopted)
    if success:
        (PROJECT / '.harness2/latest-review.json').write_text(json.dumps({'root': str(root), 'report': adopted[-1]['htmlReport']}, indent=2) + '\n')
    print(f"Harness²: {'completado' if success else 'falló'}. Evidencia: {root}")
    return 0 if success else 1


if __name__ == '__main__':
    raise SystemExit(main())
