(function ($) {

  "use strict";


  //Hide Loading Box (Preloader)
  function handlePreloader() {
    if ($('.preloader').length) {
      $('.preloader').delay(200).fadeOut(500);
    }
  }


  //Update header style + Scroll to Top
  function headerStyle() {
    if ($('.main-header-new').length) {
      var mainHeader = $('.main-header-new').height();
      var windowpos = $(window).scrollTop();
      if (windowpos >= mainHeader) {
        $('.bounce-in-header').addClass('now-visible');
        $('.scroll-to-top').fadeIn(300);
      } else {
        $('.bounce-in-header').removeClass('now-visible');
        $('.scroll-to-top').fadeOut(300);
      }
    }
  }

  headerStyle();


  //Submenu Dropdown Toggle
  if ($('.main-header-new li.dropdown ul').length) {
    $('.main-header-new li.dropdown').append('<div class="dropdown-btn"></div>');

    //Dropdown Button
    $('.main-header-new li.dropdown .dropdown-btn').on('click', function () {
      $(this).prev('ul').slideToggle(500);
    });


    //Disable dropdown parent link
    $('.navigation li.dropdown > a').on('click', function (e) {
      e.preventDefault();
    });
  }


  //Revolution Slider
  if ($('.main-slider .tp-banner').length) {
    jQuery('.main-slider .tp-banner-container .tp-banner').show()
      .revolution({
        dottedOverlay: "yes",
        delay: 10000,
        startwidth: 1200,
        startheight: 500,
        hideThumbs: 600,

        thumbWidth: 80,
        thumbHeight: 50,
        thumbAmount: 5,

        navigationType: "bullet",
        navigationArrows: "0",
        navigationStyle: "preview4",

        touchenabled: "on",
        onHoverStop: "off",

        swipe_velocity: 0.7,
        swipe_min_touches: 1,
        swipe_max_touches: 1,
        drag_block_vertical: false,

        parallax: "mouse",
        parallaxBgFreeze: "on",
        parallaxLevels: [7, 4, 3, 2, 5, 4, 3, 2, 1, 0],

        keyboardNavigation: "off",

        navigationHAlign: "center",
        navigationVAlign: "bottom",
        navigationHOffset: 0,
        navigationVOffset: 20,

        soloArrowLeftHalign: "left",
        soloArrowLeftValign: "center",
        soloArrowLeftHOffset: 20,
        soloArrowLeftVOffset: 0,

        soloArrowRightHalign: "right",
        soloArrowRightValign: "center",
        soloArrowRightHOffset: 20,
        soloArrowRightVOffset: 0,

        shadow: 0,
        fullWidth: "on",
        fullScreen: "off",

        spinner: "spinner4",

        stopLoop: "off",
        stopAfterLoops: -1,
        stopAtSlide: -1,

        shuffle: "off",

        autoHeight: "off",
        forceFullWidth: "on",

        hideThumbsOnMobile: "on",
        hideNavDelayOnMobile: 1500,
        hideBulletsOnMobile: "on",
        hideArrowsOnMobile: "on",
        hideThumbsUnderResolution: 0,

        hideSliderAtLimit: 0,
        hideCaptionAtLimit: 0,
        hideAllCaptionAtLilmit: 0,
        startWithSlide: 0,
        videoJsPath: "",
        fullScreenOffsetContainer: ""
      });

  }



  //Sponsors Slider
  if ($('.sponsors-slider').length) {
    $('.sponsors-slider').owlCarousel({
      loop: true,
      margin: 0,
      nav: true,
      smartSpeed: 500,
      autoplay: 4000,
      navText: ['<span class="fa fa-angle-left"></span>', '<span class="fa fa-angle-right"></span>'],
      responsive: {
        0: {
          items: 1
        },
        480: {
          items: 2
        },
        600: {
          items: 2
        },
        800: {
          items: 4
        },
        1200: {
          items: 6
        }
      }
    });
  }



  // Scroll to a Specific Div
  if ($('.scroll-to-target').length) {
    $(".scroll-to-target").on('click', function () {
      var target = $(this).attr('data-target');
      // animate
      $('html, body').animate({
        scrollTop: $(target).offset().top
      }, 1000);

    });
  }


  // Elements Animation
  if ($('.wow').length) {
    var wow = new WOW(
      {
        boxClass: 'wow',      // animated element css class (default is wow)
        animateClass: 'animated', // animation css class (default is animated)
        offset: 0,          // distance to the element when triggering the animation (default is 0)
        mobile: true,       // trigger animations on mobile devices (default is true)
        live: true       // act on asynchronously loaded content (default is true)
      }
    );
    wow.init();
  }


  /* ==========================================================================
     When document is Scrollig, do
     ========================================================================== */

  $(window).on('scroll', function () {
    headerStyle();
   // factCounter();
  });

  /* ==========================================================================
     When document is loaded, do
     ========================================================================== */

  $(window).on('load', function () {
    handlePreloader();
    //enableMasonry();
  });



})(window.jQuery);
