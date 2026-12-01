
$('iframe').on("load", function () {
    $(this).contents().find('img').css({width: '100%', 'height': '100%', 'object-position': 'center', 'object-fit': 'contain'});
  });

  const phmodal = document.getElementById('photoModal');
  function showModal () {
      $(phmodal).removeClass('close-modal');
      $('body').css('overflow', 'hidden');
  }
  function hideModal () {
      $(phmodal).addClass('close-modal');
      $('body').css('overflow', 'auto');        
  }
//   function enlargeDoc (elm) {
//       var src = $(elm).find('img').attr('src');
//       $('#photoModalFrame').prop('src', src)
//       showModal();
//   }
    function enlargeDoc(url) {
    if (!url) {
        console.error('Document URL not found');
        return;
    }

    $('#photoModalFrame').attr('src', url);
    $('#photoModal').css('display', 'flex');
    showModal();
}
  // function enlargeDoc(elm) {
  //       var src = $(elm).find('iframe').attr('src');
  //       $('#photoModalFrame').prop('src', src)
  //       //$('#photoModal').prop('checked', true)
  //       //var url = "https://www.example.com"; // Replace this with the URL you want to redirect to
  //   window.open(src, "_blank");
  // }
$(document).ready(function() {


// forgot-password-JS starts 

  $('#send_OTP_btn').on('click', function(){
      $('#OTP_verify_div').removeClass('d-none');
  });

  $('#verify_OTP_btn').on('click', function(){
      $('#reset_pass_div').removeClass('d-none');
      $('#Application_id_div').addClass('d-none');
  });

  $('#generate_pass_btn').on('click', function(){
      $('#reset_success_div').removeClass('d-none');
      $('#forgot_pass_main_div').addClass('d-none');
  });




});

   






