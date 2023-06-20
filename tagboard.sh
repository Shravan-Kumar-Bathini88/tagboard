export NODE_ENV=production
/usr/local/bin/forever start -s -a -c /usr/bin/node --workingDir /home/ubuntu/tagboard /home/ubuntu/tagboard/bin/www

