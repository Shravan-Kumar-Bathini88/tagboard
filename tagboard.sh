export NODE_ENV=production
/usr/local/bin/forever start -l /opt/tagboard/tagboard.log -a -c /usr/bin/node --workingDir /opt/tagboard /opt/tagboard/bin/www

