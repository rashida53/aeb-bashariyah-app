#!/usr/bin/env python3
"""Stamp out a new AEB app from the bundled template.

Example:
  scaffold.py --dest ~/personal/aeb-foo-app --slug aeb-foo-app --db-name foo \
    --umoor-name "Mawarid Bashariyah" --page "ITS|/its|Image Tool" \
    --primary "#5E3F63" --primary-dark "#432B47" --accent "#E9A951" \
    --accent-text "#9A5B12" --bg "#FBF7F1" \
    --env-from ~/personal/aeb-clearance-app/server/.env
"""
import argparse
import os
import re
import shutil
import sys

TEMPLATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'template')

PAGE_JS = """import React from 'react';
import Nav from '../../components/Nav';

const {comp} = () => {{
    return (
        <>
            <Nav />
            <div className="pageContainer">
                <h1>{heading}</h1>
            </div>
        </>
    );
}};

export default {comp};
"""

ROUTE_JS = """          <Route
            path="{path}"
            element={{
              <PrivateRoute>
                <{comp} />
              </PrivateRoute>
            }}
          />
"""


def camel(s):
    parts = re.split(r'[^A-Za-z0-9]+', s)
    return parts[0].lower() + ''.join(p.capitalize() for p in parts[1:])


def pascal(s):
    return ''.join(p.capitalize() for p in re.split(r'[^A-Za-z0-9]+', s) if p)


def parse_page(spec):
    bits = spec.split('|')
    if len(bits) != 3 or not bits[1].startswith('/'):
        sys.exit(f'--page must be "Label|/path|Heading", got: {spec}')
    label, path, heading = (b.strip() for b in bits)
    folder = path.strip('/').split('/')[0]
    return {'label': label, 'path': path, 'heading': heading,
            'folder': folder, 'comp': pascal(folder) or pascal(label)}


def write_env(dest, env_from, db_name, db_upper):
    target = os.path.join(dest, 'server', '.env')
    if os.path.exists(target):
        print(f'server/.env already exists, leaving it alone')
        return
    line = next((l.strip() for l in open(env_from) if l.startswith('MONGODB_URI_FMB=')), None)
    if not line:
        print(f'No MONGODB_URI_FMB in {env_from}; create server/.env by hand')
        return
    uri = line.split('=', 1)[1]
    base = uri.rsplit('/', 1)[0]
    with open(target, 'w') as f:
        f.write(f'MONGODB_URI_FMB={base}/fmb-stage\n')
        f.write(f'MONGODB_URI_{db_upper}={base}/{db_name}-stage\n')
    os.chmod(target, 0o600)
    print('Wrote server/.env pointing at fmb-stage and', f'{db_name}-stage (credentials not printed)')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dest', required=True)
    ap.add_argument('--slug', required=True, help='e.g. aeb-bashariyah-app')
    ap.add_argument('--db-name', required=True, help='prod db name; stage is <name>-stage')
    ap.add_argument('--umoor-name', required=True, help='e.g. "Mawarid Bashariyah"')
    ap.add_argument('--title', help='README title; default derived from slug')
    ap.add_argument('--favicon-letter')
    ap.add_argument('--page', action='append', default=[], help='"Label|/path|Heading", repeatable')
    ap.add_argument('--primary', required=True)
    ap.add_argument('--primary-dark', required=True)
    ap.add_argument('--accent', required=True)
    ap.add_argument('--accent-text', required=True, help='darker accent with >=4.5:1 contrast on white')
    ap.add_argument('--bg', required=True)
    ap.add_argument('--env-from', help='an existing app server/.env to borrow the cluster URI from')
    a = ap.parse_args()

    dest = os.path.abspath(os.path.expanduser(a.dest))
    if os.path.exists(dest) and os.listdir(dest):
        sys.exit(f'{dest} exists and is not empty; refusing to overwrite')

    pages = [parse_page(p) for p in a.page]
    db_key = camel(a.db_name)
    db_upper = re.sub(r'[^A-Za-z0-9]', '_', a.db_name).upper()
    title = a.title or ' '.join(w.upper() if w == 'aeb' else w.capitalize() for w in a.slug.split('-'))

    subs = {
        '__APP_SLUG__': a.slug,
        '__APP_TITLE__': title,
        '__UMOOR_NAME__': a.umoor_name,
        '__DB_NAME__': a.db_name,
        '__DB_KEY__': db_key,
        '__DB_UPPER__': db_upper,
        '__FAVICON_LETTER__': (a.favicon_letter or a.umoor_name.split()[-1][0]).upper(),
        '__COLOR_PRIMARY_DARK__': a.primary_dark,
        '__COLOR_PRIMARY__': a.primary,
        '__COLOR_ACCENT_TEXT__': a.accent_text,
        '__COLOR_ACCENT__': a.accent,
        '__COLOR_BG__': a.bg,
        '__PAGE_IMPORTS__': '\n'.join(
            f"const {p['comp']} = lazy(() => import('./pages/{p['folder']}/{p['comp']}'));" for p in pages),
        '__PAGE_ROUTES__': ''.join(ROUTE_JS.format(**p) for p in pages).rstrip('\n'),
        '__NAV_DESKTOP_LINKS__': '\n'.join(
            f"                        <li>\n                            <Link to=\"{p['path']}\" onClick={{closeMenu}}>{p['label']}</Link>\n                        </li>"
            for p in pages),
        '__NAV_MOBILE_LINKS__': '\n'.join(
            f"                        <Link to=\"{p['path']}\" onClick={{closeMenu}}>{p['label']}</Link>" for p in pages),
        '__README_PAGE_TREE__': ''.join(
            f"\n│       │   {'└' if i == len(pages) - 1 else '├'}── {p['folder'] + '/':<15}{p['label']} ({p['heading']}) page"
            for i, p in enumerate(pages)),
        '__README_PAGE_ROWS__': '\n'.join(
            f"| `{p['path']}` | {p['comp']} | Authenticated | {p['heading']} (placeholder) |" for p in pages),
    }

    shutil.copytree(TEMPLATE, dest, dirs_exist_ok=True)

    for root, _, files in os.walk(dest):
        for f in files:
            path = os.path.join(root, f)
            s = open(path).read()
            o = s
            for k, v in subs.items():
                s = s.replace(k, v)
            s = re.sub(r'\n(?:[ ]*\n){2,}', '\n\n', s) if s != o else s
            if s != o:
                open(path, 'w').write(s)

    for p in pages:
        d = os.path.join(dest, 'client', 'src', 'pages', p['folder'])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, p['comp'] + '.js'), 'w') as f:
            f.write(PAGE_JS.format(**p))

    leftovers = []
    for root, _, files in os.walk(dest):
        for f in files:
            if '__' in open(os.path.join(root, f)).read() and re.search(r'__[A-Z_]+__', open(os.path.join(root, f)).read()):
                leftovers.append(os.path.relpath(os.path.join(root, f), dest))
    if leftovers:
        print('WARNING: unreplaced placeholders in', leftovers)

    if a.env_from:
        write_env(dest, os.path.expanduser(a.env_from), a.db_name, db_upper)

    print(f'Scaffolded {a.slug} at {dest}')


if __name__ == '__main__':
    main()
