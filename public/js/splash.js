setInterval(function() {
    $("#dash").load(location.href + " #dash", function (responseTxt, status, xhr) {
        $('time.timeago').timeago();
    });
}, 5000);

$(document).ready(function () {
    $('time.timeago').timeago();

    autoScroll();
});

function autoScroll() {

        var scroll = $('#scroll').data('scroll');
        console.log(scroll);

        if(scroll) {
            console.log('scrolling');
            $('body').scrollTo('100%', 10000, {
                onAfter: function () {
                    
                    requestAnimationFrame(function() {
                        console.log('done');
                        $('body').scrollTo('0%', 10000, {
                            onAfter: function () {
                                requestAnimationFrame(function() {
                                    console.log('done');
                                    autoScroll();
                                });
                            }
                        });
                    });
                }
            });
        }
        else {
            setTimeout(function() {
                console.log('retrying');
                autoScroll();
            }, 5000);
        }

}
