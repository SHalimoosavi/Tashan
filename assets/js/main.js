(function () {
  'use strict';
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  var box = document.getElementById('lightbox');
  if (box && typeof box.showModal === 'function') {
    var img = box.querySelector('img');
    document.querySelectorAll('.g-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        img.src = btn.dataset.full;
        img.alt = btn.dataset.alt || '';
        img.width = Number(btn.dataset.w) || 654;
        img.height = Number(btn.dataset.h) || 610;
        box.showModal();
      });
    });
    box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  } else {
    document.querySelectorAll('.g-item').forEach(function (b) { b.disabled = true; });
  }

  var priceNodes = document.querySelectorAll('[data-catalogue-price]');
  if (priceNodes.length) {
    fetch('data/catalogue.json').then(function (response) {
      if (!response.ok) throw new Error('Catalogue unavailable');
      return response.json();
    }).then(function (catalogue) {
      priceNodes.forEach(function (node) {
        var product = catalogue.products.find(function (item) { return item.slug === node.dataset.cataloguePrice; });
        if (product) node.textContent = '₹' + Number(product.price).toLocaleString('en-IN');
      });
    }).catch(function () { priceNodes.forEach(function (node) { node.textContent = 'Price on request'; }); });
  }
  var videoCatalogueUrl = document.currentScript && document.currentScript.src
    ? new URL('../../data/catalogue.json', document.currentScript.src).href
    : null;
  if (videoCatalogueUrl && document.querySelector('.store-video-card [data-video-price]')) {
    fetch(videoCatalogueUrl).then(function (response) {
      if (!response.ok) throw new Error('Catalogue request failed');
      return response.json();
    }).then(function (catalogue) {
      document.querySelectorAll('.store-video-card [data-video-price]').forEach(function (price) {
        var product = (catalogue.products || []).find(function (item) { return item.slug === price.dataset.videoPrice; });
        if (!product) return;
        price.textContent = 'From ₹' + product.price;
        var link = price.parentElement.querySelector('[data-video-order]');
        if (link) {
          var message = "Hi Tashan Clothing, I'd like to order " + product.name + " (from ₹" + product.price + "). Please share available sizes, colours and the final price.";
          link.href = 'https://wa.me/919000900130?text=' + encodeURIComponent(message);
        }
      });
    }).catch(function () {});
  }

  var storeVideos = document.querySelectorAll('.store-video-card video');
  if (storeVideos.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        if (entry.isIntersecting) {
          var playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(function () {});
        } else {
          video.pause();
        }
      });
    }, { root: null, rootMargin: '200px 0px', threshold: 0.1 });
    storeVideos.forEach(function (video) { videoObserver.observe(video); });
  } else {
    storeVideos.forEach(function (video) { video.pause(); });
  }

  var yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
