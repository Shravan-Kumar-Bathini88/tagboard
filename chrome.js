var child = require('child_process');

var cmd = 'pgrep chrome'
restartChrome();
setInterval(restartChrome,30000);

function restartChrome() {

    child.exec(cmd,function(err,stdout,stderr){
        if(err){
            console.log("Starting chrome" + new Date().toLocaleString() + stderr );
            child.exec('~/chrome.sh',function(err,stdout,stderr){
                if(err){
                    console.log("Chrome restart failed" + new Date().toLocaleString() + stderr);
                }
                else {
                    console.log("Chrome restarted" + new Date().toLocaleString())
                }
            });
        }
        //else {
        //    console.log("chrome running" + new Date().toLocaleString() + stdout );
        //}
    });
}

