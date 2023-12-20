export NODE_ENV=production
/usr/local/bin/forever start -s -a -c /usr/bin/node --workingDir /opt/tagboard /opt/tagboard/bin/www

