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
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
