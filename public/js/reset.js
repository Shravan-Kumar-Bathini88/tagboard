$('#resetReset')
    .on('click',
        function(element) { $.post('reset').done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); }); });
