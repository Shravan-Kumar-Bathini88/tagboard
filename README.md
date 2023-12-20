# Tagboard

Version: 1.5

Electronic tagboard system running on Node.js
Manages the tagging on and off of RFID cards in a centralised database across multiple tagboards.

Sentinel server is used to manage the database and provide a web interface.
Web interface provides a UI for viewing ID card statuses, add new ID cards and view tag history.
MineARC devices can be assigned to ID cards and will be displayed on the web interface.

## Version Changes

Replacing a tag on/off parameter to instead denote zones, tagboards are placed at the border of two zones and will switch a card between those zones.
Replaced API route calls with websocket connections to reduce latency on the HMI.
Added splash screen route to be accessed by display screen on the tagboard to display ID cards within the tagboards primary zone.

## Getting Started

These instructions will get you a copy of the project up and running.

### Prerequisites

```
** Linux **
apt-get install nodejs
apt-get install npm
apt-get install firefox-esr

** Windows **
Install [chocolatey](https://chocolatey.org/install)
choco install nodejs-lts
```

### Installing HMI

```
git clone https://github.com/MineARC/tagboard.git
cd tagboard
npm install
./tagboard.sh
```

### Commissioning

```
Flash SD card with image located in repository [Here](https://github.com/MineARC/tagboard/releases)
Ensure tagboard launches on boot - if fails add crontab job to launch tagboard.sh on boot

Plug keyboard into hmi and press alt-tab to switch to terminal
Move matching type database default database.js to /opt/tagboard/database.js
Configure IP address and credentials of sentinel server in /opt/tagboard/database.js
Power cycle hmi

Update application with:
    - git pull
    - npm install

Hmi can also be accessed via ssh. Login: root Password: Guardian1
```

### Database

* Refer to MineARC Sentinel Server documentation [Here](https://github.com/MineARC/sentinel)

### Installing Server

* Refer to MineARC Sentinel Server documentation [Here](https://github.com/MineARC/sentinel)

### Troubleshooting

```
Errors running bash files (tagboard.sh and firefox.sh)
    - clear non linux characters with sed command
    - sed -i 's/\r$//' filename
    - check executable flag on files

Remove cursor
    - sudo apt-get install unclutter
    - unclutter -idle 0.1 -root
    - in crontab -e @reboot unclutter -idle 0

Remove screen flickering
    - sudo apt-get install cvt
    - create modeline with cvt 1024 600 75
    - create /etc/X11/xorg.conf.d/10-monitor.conf using the modeline. Example [Here](https://bbs.archlinux.org/viewtopic.php?id=217719)

Randomised interface names
    - mask config file with symlink to /dev/null
    - sudo rm /lib/udev/rules.d/80-net-setup-link.rules
    - sudo ln -s /dev/null /lib/udev/rules.d/80-net-setup-link.rules
```

## Authors

* **Mitchell Pontague** - [mitchellpontague](https://github.com/mitchellpontague)
* **Nicholas Ebsworth** - [ThatWrenchDev](https://github.com/ThatWrenchDev)
