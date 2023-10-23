
$(document).ready(function () {

    autoScroll();
});

function autoScroll() {
    $('body').scrollTo('100%', 10000, {
        onAfter: function () {
            
             requestAnimationFrame(function() {
                console.log('done');
                $('body').scrollTo('0%', 10000, {
                    onAfter: function () {
                        requestAnimationFrame(function() {
                
                            autoScroll();
                        });
                    }
                });
            });
        }
    });
}
