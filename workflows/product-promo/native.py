#!/usr/bin/env python3
"""Deterministic execution of the pinned ShotCraft template; Codex designs shots."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO))
from core.project import digest, now, probe, project_lock, read_json, write_json

HERE = Path(__file__).resolve().parent
UPSTREAM = REPO / 'video-shotcraft'
COMMIT = '5a2e98daade313c4f376120f38427eb19a108e8c'
PROJECTS = Path.home() / 'Movies/WinterVideoAgentProjects'
CACHE = Path.home() / 'Library/Caches/WinterVideoAgent'
FILES = ('src', 'public', 'package.json', 'remotion.config.ts', 'tsconfig.json')


def run(command, cwd, env=None):
    subprocess.run([str(x) for x in command], cwd=cwd, env=env, check=True)


def inventory(root):
    return {str(p.relative_to(root)): digest(p) for p in sorted(root.rglob('*'))
            if p.is_file() and 'node_modules' not in p.parts}


def project_path(value):
    path = Path(value).expanduser().resolve()
    if PROJECTS.resolve() not in path.parents:
        raise ValueError(f'Projects must be inside {PROJECTS}')
    return path


def load_project(path):
    record = read_json(path / 'project.json')
    if record.get('workflow') != 'product-promo' or record.get('engine') != 'shotcraft-native':
        raise ValueError('This command requires a native ShotCraft project')
    if Path(record['native_project']).resolve() != path / 'work/shotcraft':
        raise ValueError('Native project must remain in this project’s work/shotcraft directory')
    return record


def copy_engine(source, target):
    target.mkdir(parents=True)
    for name in FILES:
        item = source / name
        if item.is_dir():
            shutil.copytree(item, target / name)
        else:
            shutil.copy2(item, target / name)


def init(args, project):
    if project.exists():
        raise ValueError('Project already exists; existing projects are never overwritten')
    actual = subprocess.check_output(['git', '-C', str(UPSTREAM), 'rev-parse', 'HEAD'], text=True).strip()
    dirty = subprocess.check_output(['git', '-C', str(UPSTREAM), 'status', '--porcelain'], text=True).strip()
    if actual != COMMIT or dirty:
        raise ValueError('ShotCraft must match the clean, pinned source commit')
    if digest(UPSTREAM / 'template/package.json') != digest(HERE / 'runtime/package.json'):
        raise ValueError('Upstream package manifest differs from the maintained runtime')
    project.mkdir(parents=True, exist_ok=False)
    for folder in ('input', 'assets', 'decisions', 'work', 'preview', 'renders', 'deliverables'):
        (project / folder).mkdir(parents=True)
    engine = project / 'work/shotcraft'
    copy_engine(UPSTREAM / 'template', engine)
    shutil.copy2(HERE / 'runtime/package-lock.json', engine / 'package-lock.json')
    shutil.copy2(UPSTREAM / 'template/TEMPLATE.md', project / 'input/upstream-template.md')
    shutil.copy2(UPSTREAM / 'assets/audio/ATTRIBUTION.md', project / 'assets/audio-attribution.md')
    files = inventory(engine)
    files.pop('package-lock.json')
    source = {'repository': 'video-shotcraft', 'commit': COMMIT, 'original_path': 'template/',
              'copied_at': now(), 'files': files, 'adaptations': [],
              'added_runtime_lock': {'origin': 'workflows/product-promo/runtime/package-lock.json',
                                     'sha256': digest(engine / 'package-lock.json')},
              'purpose': 'Native template integration; demo screenshots must be replaced for publication'}
    write_json(project / 'input/source-provenance.json', source)
    record = {'schema_version': 1, 'workflow': 'product-promo', 'engine': 'shotcraft-native',
              'created_at': now(), 'status': 'initialized', 'kind': 'upstream-template-reference',
              'native_project': str(engine), 'source': source['commit'], 'outputs': []}
    write_json(project / 'project.json', record)
    return record


def executable(value):
    path = Path(value).expanduser().resolve()
    if not path.is_file() or not os.access(path, os.X_OK):
        raise ValueError(f'Executable not available: {path}')
    return str(path)


def environment(node):
    env = dict(os.environ)
    env['PATH'] = str(Path(node).parent) + os.pathsep + env.get('PATH', '')
    return env


def verify_runtime(root):
    for path in ('package.json', 'package-lock.json'):
        if digest(root / path) != digest(HERE / 'runtime' / path):
            raise ValueError(f'Runtime {path} changed; prepare a compatible runtime')
    manifest = read_json(HERE / 'runtime/package.json')
    for group in ('dependencies', 'devDependencies'):
        for package, version in manifest[group].items():
            if read_json(root / 'node_modules' / package / 'package.json')['version'] != version:
                raise ValueError(f'Unexpected installed version of {package}')


def prepare(args, project):
    record = load_project(project)
    node = executable(args.node or shutil.which('node') or '')
    browser = executable(args.browser)
    lock_hash = digest(HERE / 'runtime/package-lock.json')
    runtime = CACHE / f'shotcraft-{COMMIT[:7]}-{lock_hash[:12]}'
    runtime.mkdir(parents=True, exist_ok=True)
    with project_lock(runtime):
        for name in ('package.json', 'package-lock.json'):
            target = runtime / name
            if target.exists() and digest(target) != digest(HERE / 'runtime' / name):
                raise ValueError(f'Cached runtime manifest changed: {target}')
            shutil.copy2(HERE / 'runtime' / name, target)
        if not (runtime / 'ready.json').exists():
            run(['npm', 'ci', '--no-audit', '--no-fund', '--cache', CACHE / 'npm'], runtime, environment(node))
            verify_runtime(runtime)
            write_json(runtime / 'ready.json', {'lock_sha256': lock_hash, 'installed_at': now()})
        verify_runtime(runtime)
    engine = Path(record['native_project'])
    link = engine / 'node_modules'
    if link.is_symlink() and link.resolve() == runtime / 'node_modules':
        pass
    elif link.exists() or link.is_symlink():
        raise ValueError('Existing node_modules is not the selected shared runtime')
    else:
        link.symlink_to(runtime / 'node_modules', target_is_directory=True)
    runtime_info = {'root': str(runtime), 'node': node, 'browser': browser, 'lock_sha256': lock_hash,
                    'node_version': subprocess.check_output([node, '--version'], text=True).strip(),
                    'browser_version': subprocess.check_output([browser, '--version'], text=True).strip()}
    record['runtime'] = runtime_info
    run([node, runtime / 'node_modules/typescript/bin/tsc', '--noEmit'], engine, environment(node))
    record['status'] = 'prepared'
    write_json(project / 'project.json', record)
    return runtime_info


def render(args, project):
    record = load_project(project)
    config = record['runtime']
    runtime = Path(config['root'])
    verify_runtime(runtime)
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*', args.version):
        raise ValueError('Version must contain only letters, digits, underscore and hyphen')
    if args.frames and not re.fullmatch(r'\d+-\d+', args.frames):
        raise ValueError('Frames must be an inclusive zero-based START-END range')
    if args.frames and int(args.frames.split('-')[0]) > int(args.frames.split('-')[1]):
        raise ValueError('Frame range is reversed')
    output = project / ('preview' if args.frames else 'renders') / f'{args.version}.mp4'
    snapshot = project / 'work/runs' / args.version
    if output.exists() or snapshot.exists():
        raise ValueError('Version already exists; choose a new version to preserve prior work')
    engine = Path(record['native_project'])
    if digest(engine / 'package.json') != digest(HERE / 'runtime/package.json'):
        raise ValueError('Project dependency changes require a new maintained runtime')
    copy_engine(engine, snapshot)
    shutil.copy2(HERE / 'runtime/package-lock.json', snapshot / 'package-lock.json')
    files = inventory(snapshot)
    (snapshot / 'node_modules').symlink_to(runtime / 'node_modules', target_is_directory=True)
    node = executable(config['node'])
    browser = executable(config['browser'])
    command = [node, runtime / 'node_modules/@remotion/cli/remotion-cli.js', 'render',
               'src/index.ts', 'AiflPromo', output, '--codec=h264', '--crf=18',
               '--concurrency=2', '--browser-executable', browser, '--log=error']
    if args.frames:
        command += ['--frames', args.frames]
    result = {'version': args.version, 'started_at': now(), 'snapshot': str(snapshot),
              'source_commit': record['source'], 'runner_sha256': digest(Path(__file__)),
              'source_files': files, 'runtime': config, 'command': [str(x) for x in command],
              'output': str(output), 'status': 'rendering', 'user_review': 'pending'}
    manifest = snapshot / 'run.json'
    write_json(manifest, result)
    try:
        run([node, runtime / 'node_modules/typescript/bin/tsc', '--noEmit'], snapshot, environment(node))
        run(command, snapshot, environment(node))
        result.update({'status': 'awaiting-user', 'completed_at': now(),
                       'sha256': digest(output), 'media': probe(output)})
    except (subprocess.CalledProcessError, ValueError, OSError) as error:
        result.update({'status': 'failed', 'error': str(error)})
        write_json(manifest, result)
        raise
    write_json(manifest, result)
    record['outputs'].append({'version': args.version, 'path': str(output), 'manifest': str(manifest),
                              'sha256': result['sha256'], 'status': 'awaiting-user'})
    record['status'] = 'awaiting-user'
    write_json(project / 'project.json', record)
    return record['outputs'][-1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('init').add_argument('project')
    prepare_parser = commands.add_parser('prepare')
    prepare_parser.add_argument('project')
    prepare_parser.add_argument('--node')
    prepare_parser.add_argument('--browser', required=True)
    render_parser = commands.add_parser('render')
    render_parser.add_argument('project')
    render_parser.add_argument('--version', required=True)
    render_parser.add_argument('--frames', help='inclusive zero-based frame range; omit for full film')
    args = parser.parse_args()
    project = project_path(args.project)
    if args.command == 'init':
        result = init(args, project)
    else:
        with project_lock(project):
            result = globals()[args.command](args, project)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
