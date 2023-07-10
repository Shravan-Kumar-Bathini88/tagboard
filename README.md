# Tagboard

Version: 1.4 - PO748 Oz Minerals

Electronic tagboard system running on Node.js
Manages the tagging on and off of RFID cards in a centralised database across multiple tagboards.
Running the application in a web browser allows access to UI for viewing card statuses, add new cards and view tag history.

## Version Changes

Replacing a tag on/off parameter to instead denote zones, tagboards are placed at the border of two zones and will switch a card between those zones.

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
Errors running bash files (calstation.sh and firefox.sh)
    - clear non linux characters with sed command
    - sed -i 's/\r$//' filename
```

## Authors

* **Mitchell Pontague** - [mitchellpontague](https://github.com/mitchellpontague)
* **Nicholas Ebsworth** - [ThatWrenchDev](https://github.com/ThatWrenchDev)

