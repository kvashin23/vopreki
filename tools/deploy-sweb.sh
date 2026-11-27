#!/bin/sh
# Выкладка боевого сайта академиявопреки.рф на SpaceWeb (Git Bash):
#   sh tools/deploy-sweb.sh
# Нужен SSH-хост sweb-vopreki в ~/.ssh/config (77.222.40.47, пользователь q4697127ma, ключ ~/.ssh/sweb_vopreki;
# публичный ключ лежит на сервере в ~/.ssh/authorized_keys). SSH на SpaceWeb включается в панели
# «Инструменты → SSH» на 24 часа — если вход не проходит, включите его там снова.
# Выкладываются закоммиченные файлы сайта (без src/, tools/, .docs/ и служебных) + .htaccess.
# Файлы, которых больше нет в репозитории, на сервере не удаляются.
set -e
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
git ls-files -z | tr '\0' '\n' \
  | grep -v -E '^(src/|tools/|\.docs/|\.claude/|README\.md$|package\.json$|vercel\.json$|\.drone\.yml$|\.gitignore$|\.gitattributes$)' \
  > "$tmp/list"
tar -cf "$tmp/site.tar" -T "$tmp/list"
scp -q "$tmp/site.tar" sweb-vopreki:site-new.tar
ssh sweb-vopreki 'tar -xf site-new.tar -C public_html && rm site-new.tar && echo "Выложено: $(date)"'
rm -rf "$tmp"
