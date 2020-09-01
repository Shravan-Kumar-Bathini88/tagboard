export NODE_ENV=production
/usr/local/bin/forever start -s -a -c /usr/local/bin/node --workingDir /home/pi/Documents/tagboard /home/pi/Documents/tagboard/bin/www
