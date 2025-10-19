var timeout_ret;
var selectedZone = null;
var selectedZoneName = null;
var selectedSubProject = null;
var selectedZoneColour = null;
// Numpad functionality removed - using direct zone selection instead
var currentlyTagging = false;

var data = {};

// connect to the websocket to grab scanned card data
function connect() {
    //var socket = new WebSocket("ws://localhost:1337/api");
    var socket = new WebSocket("ws://192.168.168.197:1337/api");

    socket.onopen = function(e) {
        console.log("[open] Connection established");
    }

    socket.onmessage = function(event) {

        if(currentlyTagging == false) {
            data = JSON.parse(event.data);

            // initiate a tag event
            if(data.device.type == 'chamber') {
                chamber();
            }
            else if(data.device.type == 'admin') {
                admin();
            }
            else {
                // Skip numpad and go directly to zone selection/tag off
                showZoneSelection();
            }
        
        }
    }

    socket.onerror = function(error) {
        Toastify({
            text: 'Connection to server failed',
            duration: 3000,
            backgroundColor: "red",
            position: "center",
        }).showToast();
    }

    socket.onclose = function(event) {
        setTimeout(connect(), 500);
    }
}

connect();
hmi_update();


// Zone selection functionality
function showZoneSelection() {
    // First, fetch the current card status to check if it's already tagged in
    fetch(`/hmi-update/card-status/${data.hmi.card_no}`)
        .then(response => response.json())
        .then(cardData => {
            console.log('Card zone status:', cardData.zone, 'Zone name:', cardData.zone_name);
            
            // Check if card is already tagged into a zone
            if (cardData.zone && cardData.zone !== '') {
                // Card is already tagged in - tag them off
                console.log('Card is already tagged in zone:', cardData.zone, '- tagging off');
                // Update the data object with current zone info
                data.hmi.zone = cardData.zone;
                data.hmi.zone_name = cardData.zone_name;
                tagOffFromZone();
                return;
            }


            
            //Card is not tagged in - fetch the time information and show zone selection
            fetchCardTimeInfo();
        })
        .catch(error => {
            console.error('Error fetching card status:', error);
            // Fallback to showing zone selection
            showZoneSelectionModal();
        });
}

//Function to fetch card time information and show zone selection
function fetchCardTimeInfo() {
    fetch(`/hmi-update/card-time/${data.hmi.card_no}`)
        .then(response => response.json())
        .then(timeData => {
            console.log('Card time information:', timeData);

            //Store time information for display
            data.hmi.time_info = timeData;
            //Show zone selection modal with time information
            showZoneSelectionModal();
        })
        .catch(error => {
            console.error('Error fetching card time information:', error);
            //Fallback to showing zone selection
            showZoneSelectionModal();
        });
}

function showZoneSelectionModal() {
    // Card is not tagged in - show zone selection
    const zoneSelect = document.getElementById('zoneSelect');
    const customDropdownList = document.getElementById('customDropdownList');
    
    zoneSelect.innerHTML = '<option value="">-- Select Project --';
    
    // Clear only the dropdown items, keep the scroll arrows
    const existingItems = customDropdownList.querySelectorAll('.custom-dropdown-item');
    existingItems.forEach(item => item.remove());

    // Display time information if available
    displayCardTimeInfo();

    // Fetch zones from database
    fetch('/hmi-update/zones')
        .then(response => response.json())
        .then(zoneData => {
            if (zoneData.zones && zoneData.zones.length > 0) {
                zoneData.zones.forEach(zone => {
                    // Add to native select
                    const option = document.createElement('option');
                    option.value = zone.id;
                    option.textContent = zone.name;
                    
                    // Add time information to zone option if available
                    if (data.hmi && data.hmi.timeInfo && data.hmi.timeInfo.zone_times && data.hmi.timeInfo.zone_times[zone.id]) {
                        const timeInfo = data.hmi.timeInfo.zone_times[zone.id];
                        option.textContent += ` (${timeInfo.formatted_time})`;
                    }
                    
                    // Store zone colour for later use
                    option.dataset.colour = zone.colour;
                    zoneSelect.appendChild(option);
                    
                    // Add to custom dropdown
                    const customItem = document.createElement('div');
                    customItem.className = 'custom-dropdown-item';
                    customItem.dataset.value = zone.id;
                    customItem.dataset.colour = zone.colour;
                    customItem.textContent = option.textContent;
                    
                                         customItem.addEventListener('click', function() {
                         zoneSelect.value = this.dataset.value;
                         zoneSelect.dataset.colour = this.dataset.colour;
                         
                         // Update the selectedIndex to match the selected value
                         const options = zoneSelect.querySelectorAll('option');
                         for (let i = 0; i < options.length; i++) {
                             if (options[i].value === this.dataset.value) {
                                 zoneSelect.selectedIndex = i;
                                 break;
                             }
                         }
                         
                         const dropdownWrapper = document.getElementById('dropdownWrapper');
                         dropdownWrapper.style.display = 'none';
                         
                         // Remove selected class from all items
                         const allItems = customDropdownList.querySelectorAll('.custom-dropdown-item');
                         allItems.forEach(item => item.classList.remove('selected'));
                         
                         // Add selected class to clicked item
                         this.classList.add('selected');
                         
                         console.log('Selected zone:', this.dataset.value, 'Text:', this.textContent);
                         console.log('zoneSelect.value is now:', zoneSelect.value);
                         console.log('zoneSelect.selectedIndex is now:', zoneSelect.selectedIndex);
                     });
                    
                    customDropdownList.appendChild(customItem);
                });
            } else {
                // Fallback to device zones if database zones not available
            
            }
        })
        .catch(error => {
            console.error('Error fetching zones:', error);
        
        });
        
    // Show the zone selection modal
    $('#zoneSelection').modal('show');
    
    // Show dropdown by default after modal is shown 
    $('#zoneSelection').off('shown.bs.modal');
    $('#zoneSelection').on('shown.bs.modal', function() {
        console.log('Modal shown, showing dropdown...');
        showDropdown();
    });
    
    // Fallback: show dropdown after a short delay
    setTimeout(() => {
        showDropdown();
    }, 500);
    
    function showDropdown() {
        const dropdownWrapper = document.getElementById('dropdownWrapper');
        if (dropdownWrapper && dropdownWrapper.style.display === 'none') {
            console.log('Showing dropdown...');
            dropdownWrapper.style.display = 'flex';
            setTimeout(() => {
                setupScrollArrows();
            }, 100);
        }
    }
    
    // Add click handler for custom dropdown
    const existingClickHandler = zoneSelect._clickHandler;
    if (existingClickHandler) {
        zoneSelect.removeEventListener('click', existingClickHandler);
    }
    
    const clickHandler = function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const dropdownWrapper = document.getElementById('dropdownWrapper');
        if (dropdownWrapper.style.display === 'none') {
            dropdownWrapper.style.display = 'flex';
            setTimeout(() => {
                setupScrollArrows();
            }, 100);
        } else {
            dropdownWrapper.style.display = 'none';
        }
    };
    
    zoneSelect.addEventListener('click', clickHandler);
    zoneSelect._clickHandler = clickHandler; 
    
    // Prevent native select from opening (
    const existingMouseDownHandler = zoneSelect._mouseDownHandler;
    if (existingMouseDownHandler) {
        zoneSelect.removeEventListener('mousedown', existingMouseDownHandler);
    }
    
    const mouseDownHandler = function(e) {
        e.preventDefault();
    };
    zoneSelect.addEventListener('mousedown', mouseDownHandler);
    zoneSelect._mouseDownHandler = mouseDownHandler;
    
    const existingKeyDownHandler = zoneSelect._keyDownHandler;
    if (existingKeyDownHandler) {
        zoneSelect.removeEventListener('keydown', existingKeyDownHandler);
    }
    
    const keyDownHandler = function(e) {
        e.preventDefault();
    };
    zoneSelect.addEventListener('keydown', keyDownHandler);
    zoneSelect._keyDownHandler = keyDownHandler;
    
    // Close dropdown when clicking outside (remove existing handler first)
    const existingDocumentClickHandler = document._documentClickHandler;
    if (existingDocumentClickHandler) {
        document.removeEventListener('click', existingDocumentClickHandler);
    }
    
    const documentClickHandler = function(e) {
        if (!e.target.closest('.custom-dropdown-container')) {
            const dropdownWrapper = document.getElementById('dropdownWrapper');
            dropdownWrapper.style.display = 'none';
        }
    };
    document.addEventListener('click', documentClickHandler);
    document._documentClickHandler = documentClickHandler;
    
    // Setup scroll arrows functionality
    function setupScrollArrows() {
        const scrollUp = document.getElementById('scrollUp');
        const scrollDown = document.getElementById('scrollDown');
        const dropdownList = document.getElementById('customDropdownList');
        
        
        // Check if all elements exist before proceeding
        if (!scrollUp || !scrollDown || !dropdownList) {
            console.warn('Scroll arrow elements not found, skipping scroll arrow setup');
            return;
        }
        
        // Scroll up arrow
        scrollUp.addEventListener('click', function(e) {
            e.stopPropagation();
            dropdownList.scrollTop -= 50; // Scroll up by 50px
            updateScrollArrowStates();
        });
        
        // Scroll down arrow
        scrollDown.addEventListener('click', function(e) {
            e.stopPropagation();
            dropdownList.scrollTop += 50; // Scroll down by 50px
            updateScrollArrowStates();
        });
        
        // Update arrow states based on scroll position
        function updateScrollArrowStates() {
            const isAtTop = dropdownList.scrollTop <= 0;
            const isAtBottom = dropdownList.scrollTop >= (dropdownList.scrollHeight - dropdownList.clientHeight);
            
            scrollUp.classList.toggle('disabled', isAtTop);
            scrollDown.classList.toggle('disabled', isAtBottom);
        }
        
        // Initial state update
        updateScrollArrowStates();
        
        // Update states when scrolling
        dropdownList.addEventListener('scroll', updateScrollArrowStates);
    }
}

function displayCardTimeInfo() {
    if (!data.hmi.timeInfo || !data.hmi.timeInfo.zone_times) {
        return;
    }
    
    // Create time summary display
    let timeSummary = '<div class="time-summary mb-3">';
    timeSummary += '<h6>Time Spent in Zones:</h6>';
    
    Object.keys(data.hmi.timeInfo.zone_times).forEach(zoneId => {
        const timeInfo = data.hmi.timeInfo.zone_times[zoneId];
        timeSummary += `<div class="zone-time">`;
        timeSummary += `<strong>${timeInfo.zone_name}:</strong> ${timeInfo.formatted_time}`;
        timeSummary += `</div>`;
    });
    
    timeSummary += '</div>';
    

    const timeContainer = document.getElementById('timeSummaryContainer');
    if (timeContainer) {
        timeContainer.innerHTML = timeSummary;
    }
}

// Function to tag off from current zone
function tagOffFromZone() {
    console.log('Tagging off card from zone:', data.hmi.zone, 'Zone name:', data.hmi.zone_name);
    
    // Double-check the zone information before proceeding
    if (!data.hmi.zone || data.hmi.zone === '') {
        console.error('No zone information available for tag off');
        Toastify({
            text: 'Error: No zone information available',
            duration: 3000,
            backgroundColor: "red",
            position: "center",
        }).showToast();
        return;
    }
    
    // Send tag off request
    $.post('/hmi-update/tag_off', {
        card_no: data.hmi.card_no,
        current_zone: data.hmi.zone,
        zone_name: data.hmi.zone_name || 'Unknown Zone'
    })
    .done(() => {
        // Display success info
        var x = document.getElementsByClassName("details");
        var y = document.getElementsByClassName("alert");
        
        x[0].innerText = "Name: " + data.hmi.name;
        x[1].innerText = "Date: " + data.hmi.date;
        x[2].innerText = "Time: " + data.hmi.time;
        
        y[0].innerText = "Tagged Off from: " + (data.hmi.zone_name || 'Unknown Zone');
        $("body").removeClass('bg-dark');
        $("body").addClass('bg-success');
        //-$("body").css('background-color', zoneColour);
        
        // Clear out scanned card data then call hmi_update again
        clearTimeout(timeout_ret);
        timeout_ret = setTimeout(function(){
            hmi_update();
        }, 2500);
    })
    .fail((res) => {
        console.log(res.status + ' ' + res.responseText);
        // Display error message
        Toastify({
            text: res.responseText,
            duration: 3000,
            backgroundColor: "red",
            position: "center",
            style: { 
                padding: "40px",
                fontSize: "40px",
                textAlign: "center",
            },
        }).showToast();
        
        // Clear out scanned card data then call hmi_update again
        clearTimeout(timeout_ret);
        timeout_ret = setTimeout(function(){
            hmi_update();
        }, 2500);
    });
}

// Zone selection event handlers
$('#confirmZone').on('click', function() {
    const selectedZone = $('#zoneSelect').val();
    const selectedZoneName = $('#zoneSelect option:selected').text();
    const selectedZoneColour = $('#zoneSelect').data('colour') || '#198754';

    console.log('Confirm button clicked. Selected zone value:', selectedZone);
    console.log('zoneSelect element:', document.getElementById('zoneSelect'));

    if (!selectedZone) {
        Toastify({
            text: 'Please select a zone',
            duration: 3000,
            backgroundColor: "orange",
            position: "center",
        }).showToast();
        return;
    }

    // Hide zone selection modal
    $('#zoneSelection').modal('hide');

    // Show sub-project selection instead of directly processing tag
    showSubProjectSelection(selectedZone, selectedZoneName, selectedZoneColour);
});

$('#cancelZone').on('click', function() {
    // Hide zone selection modal
    $('#zoneSelection').modal('hide');
    
    // Reset and return to ready state
    clearTimeout(timeout_ret);
    timeout_ret = setTimeout(function(){
        hmi_update();
    }, 1000);
});



function processTagWithZone(selectedZone) {

    const zoneSelect = document.getElementById('zoneSelect');
    const selectedOption = zoneSelect.querySelector(`option[value="${selectedZone}"]`);
    
    let zoneName = '';
    let zoneColour = '';
    
    if (selectedOption) {
        zoneName = selectedOption.textContent;
        zoneColour = selectedOption.dataset.colour || '#007bff'; // Default blue if no colour
    } else {
        // Fallback to device zones if option not found
        if (selectedZone === data.device.zoneOne) {
            zoneName = data.device.zoneOneName;
            zoneColour = data.device.zoneOneColour;
        } else if (selectedZone === data.device.zoneTwo) {
            zoneName = data.device.zoneTwoName;
            zoneColour = data.device.zoneTwoColour;
        }
    }

    // Send tag request with selected zone and device code if available
    $.post('/hmi-update/tag_on', {
        card_no: data.hmi.card_no, 
        selected_zone: selectedZone,
        zone_name: zoneName,
        device: data.hmi.device_code || null
    })
    .done(() => {
        // Display success info
        var x = document.getElementsByClassName("details");
        var y = document.getElementsByClassName("alert");
        
        x[0].innerText = "Name: " + data.hmi.name;
        x[1].innerText = "Date: " + data.hmi.date;
        x[2].innerText = "Time: " + data.hmi.time;
        
        y[0].innerText = "Tagged into: " + zoneName;
        $("body").removeClass('bg-dark');
        $("body").css('background-color', zoneColour);
        
        // Clear out scanned card data then call hmi_update again
        clearTimeout(timeout_ret);
        timeout_ret = setTimeout(function(){
            hmi_update();
        }, 2500);
    })
    .fail((res) => {
        console.log(res.status + ' ' + res.responseText);
        // Display error message
        Toastify({
            text: res.responseText,
            duration: 3000,
            backgroundColor: "red",
            position: "center",
            style: { 
                padding: "40px",
                fontSize: "40px",
                textAlign: "center",
            },
        }).showToast();
        
        // Clear out scanned card data then call hmi_update again
        clearTimeout(timeout_ret);
        timeout_ret = setTimeout(function(){
            hmi_update();
        }, 2500);
    });
}



/*


*/
// submit button on numpad
$('#validate-btn').on('click', function(){

    /*
    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");
    */

    // check for valid number
    if(  inputcodeElement.val() > 0 && inputcodeElement.val() < 1000 ){
        /*
        
        // attempt to tag card in/out and assign it the lamp code
        $.post('/hmi-update/tag_on', {card_no: data.hmi.card_no, device: inputcodeElement.val()})
            .done(() => {
                
                // wipe the input field and hide the numpad
                inputcodeElement.val('');
                clearTimeout(timout_numpad);
                $('#numpad').modal('hide');

                // on a success display info on screen
                x[0].innerText = "Name: " + data.hmi.name;
                x[1].innerText = "Date: " + data.hmi.date;
                x[2].innerText = "Time: " + data.hmi.time;

                // info shown dependent on the config of the device
                if(data.hmi.tag_in == data.device.zoneOne){
                    y[0].innerText = data.device.zoneTwoName;
                    $("body").removeClass('bg-dark');
                    $("body").css('background-color', data.device.zoneTwoColour);
                }
                else {
                    y[0].innerText = data.device.zoneOneName;
                    $("body").removeClass('bg-dark');
                    $("body").css('background-color', data.device.zoneOneColour);       
                }

                // clear out scanned card data then call hmi_update again
                clearTimeout(timeout_ret);
                timeout_ret =setTimeout(function(){
                    hmi_update();
                }, 2500);
            })
            .fail((res) => {
                // display error message and reset numpad timer
                Toastify({
                    text: res.responseText,
                    duration: 3000,
                    backgroundColor: "red",
                    position: "center",
                }).showToast();

                inputcodeElement.val('');
                numpadTimeout();
            });
        */

        // Store the device code and check if card is already tagged in
        data.hmi.device_code = inputcodeElement.val();
        
        // wipe the input field and hide the numpad
        inputcodeElement.val('');
        clearTimeout(timout_numpad);
        $('#numpad').modal('hide');
        
        // Check if card is already tagged in by fetching current status
        fetch(`/hmi-update/card-status/${data.hmi.card_no}`)
            .then(response => response.json())
            .then(cardData => {
                if (cardData.zone && cardData.zone !== '') {
                    // Card is already tagged in - tag them off
                    data.hmi.zone = cardData.zone;
                    data.hmi.zone_name = cardData.zone_name;
                    tagOffFromZone();
                } else {
                    // Card is not tagged in - show zone selection
                    showZoneSelection();
                }
            })
            .catch(error => {
                console.error('Error fetching card status:', error);
                // Fallback to showing zone selection
                showZoneSelection();
            });
    }
    else {
        // wipe the input field and hide the numpad
        inputcodeElement.val('');
        clearTimeout(timout_numpad);
        $('#numpad').modal('hide');

        // display error message and reset numpad timer
        Toastify({
            text: "Invalid Lamp Code",
            duration: 3000,
            backgroundColor: "red",
            position: "center",
        }).showToast();
    }
});


// function to poll for scanned card data
function tagCard(){
    // set currently tagging to true
    currentlyTagging = true;

    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");

    // if a card has been scanned then post a tag on
    $.post('tag_on', {card_no: data.hmi.card_no})
        .done(() => {
            // on a success display info on screen
            x[0].innerText = "Name: " + data.hmi.name;
            x[1].innerText = "Date: " + data.hmi.date;
            x[2].innerText = "Time: " + data.hmi.time;

            // info shown dependent on the config of the device
            if(data.hmi.tag_in == data.device.zoneOne){
                y[0].innerText = data.device.zoneTwoName;
                $("body").removeClass('bg-dark');
                $("body").css('background-color', data.device.zoneTwoColour);
            }
            else {
                y[0].innerText = data.device.zoneOneName;
                $("body").removeClass('bg-dark');
                $("body").css('background-color', data.device.zoneOneColour);       
            }
            
            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                hmi_update();
            }, 2500);
        })
        .fail((res) => {
            console.log(res.status + ' ' + res.responseText);
            // on a fail display error message
            Toastify({
                text: res.responseText,
                duration: 3000,
                backgroundColor: "red",
                position: "center",
                style: { 
                    padding: "40px",
                    fontSize: "40px",
                    textAlign: "center",
                },
            }).showToast();
            
            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                hmi_update();
            }, 2500);
        });
}

function hmi_update() {
    // set currently tagging to true
    currentlyTagging = false;

    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");

    // otherwise display default screen
    x[0].innerText = " ";
    x[1].innerText = " ";
    x[2].innerText = "\nREADY";
    if(data.device ? (data.device.type == 'admin') : false) {
        y[0].innerText = 'Please tap card to register';
    }
    else {
        y[0].innerText = 'Please tap card to clock in/out for a project';
    }
    $("body").removeClass('bg-success');
    $("body").removeClass('bg-danger');
    $("body").addClass('bg-dark');   
}

function admin() {
    // set currently tagging to true
    currentlyTagging = true;
    
    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");

    // if a card has been scanned then post a chamber tag
    $.post('tag_on', {card_no: data.hmi.card_no})
        .done(() => {
            // info shown dependent on the config of the device
            y[0].innerText = "Registered to New Card";
            $("body").removeClass('bg-dark');
            $("body").css('background-color', 'blue'); 

            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                hmi_update();
            }, 2500);
        })
        .fail((res) => {
            // on a fail display error message
            Toastify({
                text: res.responseText,
                duration: 3000,
                backgroundColor: "red",
                position: "center",
                style: { 
                    padding: "40px",
                    fontSize: "40px",
                    textAlign: "center",
                },
            }).showToast();
            
            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                hmi_update();
            }, 2500);
        });
}

function chamber() {
    // set currently tagging to true
    currentlyTagging = true;

    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");

    // if a card has been scanned then post a chamber tag
    $.post('tag_on', {card_no: data.hmi.card_no})
        .done(() => {
            // on a success display info on screen
            x[0].innerText = "Name: " + data.hmi.name;
            x[1].innerText = "Date: " + data.hmi.date;
            x[2].innerText = "Time: " + data.hmi.time;

            // info shown dependent on the config of the device
            if(data.device.chamber){
                y[0].innerText = "Tagged In: " + data.device.chamberName;
                $("body").removeClass('bg-dark');
                $("body").addClass('bg-success');
            }
            else {
                y[0].innerText = "Tagged Off: " + data.device.zoneOneName;
                $("body").removeClass('bg-dark');
                $("body").css('background-color', data.device.zoneOneColour);       
            }
            
            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                hmi_update();
            }, 2500);
        })
        .fail((res) => {
            console.log(res.status + ' ' + res.responseText);
            // on a fail display error message
            Toastify({
                text: res.responseText,
                duration: 3000,
                backgroundColor: "red",
                position: "center",
                style: { 
                    padding: "40px",
                    fontSize: "40px",
                    textAlign: "center",
                },
            }).showToast();
            
            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                hmi_update();
            }, 2500);
        });
}

function showSubProjectSelection(zoneId, zoneName, zoneColour) {
    selectedZone = zoneId;
    selectedZoneName = zoneName;
    selectedZoneColour = zoneColour; // Store the colour for later use

    // Hide the zone selection modal
    $('#zoneSelection').modal('hide');

    // Show the sub-project selection modal
    $('#subProjectSelection').modal('show'); // Fixed: was 'subprojectSelection'

    // Update the project name display
    $('#selectedProjectName').text(zoneName);

    // Load the sub-projects for the selected zone
    loadSubProjects(zoneId);
}

function loadSubProjects(zoneId) {
    console.log('Loading sub-projects for zone:', zoneId);
    
    // Get the project type for this zone
    $.get('/hmi-update/zone-project-type/' + zoneId)
        .done((response) => {
            console.log('Zone project type response:', response);
            if(response.success && response.project_type) {
                // Get the sub-projects for this project type
                $.get('/hmi-update/subproject-types/' + encodeURIComponent(response.project_type))
                    .done((subProjects) => {
                        console.log('Sub-projects response:', subProjects);
                        if(subProjects.success && subProjects.sub_project_types.length > 0) {
                            populateSubProjectDropdown(subProjects.sub_project_types);
                        }
                        else {
                            console.log('No sub-projects found, skipping to tag-in');
                            // No sub-projects found for this project type, skip to confirmation
                            selectedSubProject = null;
                            confirmTagIn();
                        }
                    })
                    .fail((error) => {
                        console.log('Error loading sub-projects:', error);
                        selectedSubProject = null;
                        confirmTagIn();
                    });
            }
            else {
                console.log('No project type found, skipping to tag-in');
                // No project type found for this zone, skip to confirmation
                selectedSubProject = null;
                confirmTagIn();
            }
        })
        .fail((error) => {
            console.log('Error loading project type:', error);
            // Error loading project type, skip to confirmation
            selectedSubProject = null;
            confirmTagIn();
        });
}


function populateSubProjectDropdown(subProjectTypes) {
    console.log('Populating sub-project dropdown with:', subProjectTypes);
    const select = $('#subProjectSelect');
    const dropdownList = $('#subProjectDropdownList');

    // Clear the dropdown
    select.empty();
    dropdownList.empty();

    // default option
    select.append('<option value="">-- Select Sub-Project --</option>');

    // sub-project types dropdown
    subProjectTypes.forEach(subProjectType => {
        select.append('<option value="' + subProjectType.sub_project + '">' + subProjectType.sub_project + '</option>');
        dropdownList.append('<div class="custom-dropdown-item" data-value="' + subProjectType.sub_project + '">' + subProjectType.sub_project + '</div>');
    });

    $('#subProjectSelection').modal('show');
}

//confirm zone button handler
$('#confirmZone').on('click', function() {
    const selectedZone = $('#zoneSelect').val();
    const selectedZoneName = $('#zoneSelect option:selected').text();
    const selectedZoneColour = $('#zoneSelect').data('colour') || '#198754';

    if(selectedZone){
        showSubProjectSelection(selectedZone, selectedZoneName, selectedZoneColour);
    }
    else {
        //no zone selected, display error message
        Toastify({
            text: "Please select a zone",
            duration: 3000,
            backgroundColor: "red",
            position: "center",
        }).showToast();
    }
});

// sub-project selection button handler
$('#confirmSubProject').on('click', function() {
    selectedSubProject = $('#subProjectSelect').val();
    confirmTagIn();
});

//Add sub-project cancellation handler
$('#cancelSubProject').on('click', function() {
    $('#subProjectSelection').modal('hide');
    $('#zoneSelection').modal('show');
});

//
function confirmTagIn() {
    // Hide the sub-project selection modal
    $('#subProjectSelection').modal('hide');

    $.post('tag_on', {
        card_no: data.hmi.card_no,
        selected_zone: selectedZone,
        zone_name: selectedZoneName,
        sub_project: selectedSubProject 
    })
    .done(() => {
        // Success handling
        var x = document.getElementsByClassName("details");
        var y = document.getElementsByClassName("alert");

        x[0].innerText = "Name: " + data.hmi.name;
        x[1].innerText = "Date: " + data.hmi.date;
        x[2].innerText = "Time: " + data.hmi.time;

        y[0].innerText = selectedZoneName + (selectedSubProject ? " - " + selectedSubProject : ""); // Fixed variable name
        $("body").removeClass('bg-dark');
        $("body").css('background-color', selectedZoneColour); // Fixed variable name

        clearTimeout(timeout_ret);
        timeout_ret = setTimeout(function(){
            hmi_update();
        }, 2500);
    })
    .fail((res) => {
        console.log(res.status + ' ' + res.responseText);
        // Error handling
        Toastify({
            text: res.responseText,
            duration: 3000,
            backgroundColor: "red",
            position: "center",
        }).showToast();

        clearTimeout(timeout_ret);
        timeout_ret = setTimeout(function(){
            hmi_update();
        }, 2500);
    });
}
