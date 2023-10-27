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
apt-get install chromium-browser
apt-get install forever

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
Flash SD card with image located in repository releases
Ensure tagboard launches on boot - add crontab job to launch tagboard.sh on boot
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
```

## Authors

* **Mitchell Pontague** - [mitchellpontague](https://github.com/mitchellpontague)
* **Nicholas Ebsworth** - [ThatWrenchDev](https://github.com/ThatWrenchDev)
