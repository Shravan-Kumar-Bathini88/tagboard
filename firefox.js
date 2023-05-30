var child = require('child_process');

var cmd = 'pgrep firefox'
restartFirefox();
setInterval(restartFirefox, 30000);

function restartFirefox() {

    child.exec(cmd,function(err,stdout,stderr){
        if(err){
            console.log("Starting Firefox" + new Date().toLocaleString() + stderr );
            child.exec('./firefox.sh',function(err,stdout,stderr){
                if(err){
                    console.log("Firefox restart failed" + new Date().toLocaleString() + stderr);
                }
                else {
                    console.log("Firefox restarted" + new Date().toLocaleString())
                }
            });
        }
    });
}

