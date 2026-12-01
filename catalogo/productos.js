(() => {
    'use strict';
    const page = document.querySelector('[data-product-catalog]');
    if (!page || !window.MF3Catalogo) return;
    const {products, facets, groups = {}} = window.MF3Catalogo;
    const search = page.querySelector('#product-search');
    const filters = page.querySelector('#product-filters');
    const results = page.querySelector('#product-results');
    const feedback = page.querySelector('#product-count');
    const pagination = page.querySelector('#product-pagination');
    const previous = page.querySelector('#product-previous');
    const next = page.querySelector('#product-next');
    const position = page.querySelector('#product-position');
    const form = page.querySelector('form');
    const pageSize = 24;
    let pageNumber = 1;
    let groupKey = '';
    let groupProducts;
    const lazyImages = new Set();
    const loadImage = image => {
        if (!image || image.dataset.loaded === 'true') return;
        const source = image.dataset.src;
        if (!source) return;
        image.src = source;
        image.dataset.loaded = 'true';
        lazyImages.delete(image);
    };
    const imageObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            loadImage(entry.target);
            imageObserver.unobserve(entry.target);
        }
    }, {rootMargin: '240px 0px'}) : null;

    const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');
    const index = products.map(product => ({...product, searchText: normalize(product.search)}));

    for (const facet of facets) {
        const details = document.createElement('details');
        details.className = 'product-filter';
        const summary = document.createElement('summary');
        summary.textContent = facet.title;
        details.append(summary);
        const options = document.createElement('div');
        options.className = 'product-options';
        for (const option of facet.options) {
            const label = document.createElement('label');
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.name = facet.key;
            check.value = option.value;
            label.append(check, document.createTextNode(option.title));
            options.append(label);
        }
        details.append(options);
        filters.append(details);
    }
    const checks = Array.from(filters.querySelectorAll('input[type="checkbox"]'));
    const controls = checks.map(input => [input, input.closest('details')]);

    function restore() {
        const query = new URLSearchParams(location.search);
        search.value = query.get('q') || '';
        groupKey = query.get('grupo') || '';
        const scope = Object.prototype.hasOwnProperty.call(groups, groupKey) ? groups[groupKey] : null;
        groupProducts = scope ? new Set(scope.ids) : undefined;
        page.querySelector('h1').textContent = scope ? scope.title : 'Catálogo';
        page.querySelector('#product-full-catalog').hidden = !scope;
        pageNumber = Math.max(1, Number.parseInt(query.get('pagina'), 10) || 1);
        for (const [input, details] of controls) {
            input.checked = query.getAll(input.name).includes(input.value);
            if (input.checked) details.open = true;
        }
    }

    function selectedFilters() {
        const active = new Map();
        for (const input of checks) {
            if (!input.checked) continue;
            const choices = active.get(input.name) || [];
            choices.push(input.value);
            active.set(input.name, choices);
        }
        return active;
    }

    function save(active) {
        const url = new URL(location.href);
        url.search = '';
        if (groupProducts) url.searchParams.set('grupo', groupKey);
        if (search.value.trim()) url.searchParams.set('q', search.value.trim());
        for (const [name, values] of active) {
            for (const value of values) url.searchParams.append(name, value);
        }
        if (pageNumber > 1) url.searchParams.set('pagina', pageNumber);
        if (url.href !== location.href) {
            try { history.replaceState(null, '', url.href); }
            catch (error) { if (location.protocol !== 'file:' || error.name !== 'SecurityError') throw error; }
        }
    }

    function card(product) {
        const item = document.createElement('article');
        item.className = 'catalog-card';
        const link = document.createElement('a');
        link.href = product.url;
        if (product.image) {
            const picture = document.createElement('picture');
            const image = new Image();
            image.dataset.src = product.image;
            image.loading = 'lazy';
            image.decoding = 'async';
            image.alt = '';
            picture.append(image);
            link.append(picture);
            lazyImages.add(image);
            if (imageObserver) imageObserver.observe(image);
        }
        const title = document.createElement('h2');
        title.className = 'card-title';
        title.textContent = product.title;
        link.append(title);
        item.append(link);
        return item;
    }

    function render() {
        const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
        const active = selectedFilters();
        const constraints = Array.from(active);
        const matches = index.filter(product => {
            if (groupProducts && !groupProducts.has(product.id)) return false;
            if (!words.every(word => product.searchText.includes(word))) return false;
            if (product.visibility === 'search-only' && words.length === 0) return false;
            if (product.visibility === 'catalog-only' && words.length > 0) return false;
            return constraints.every(([name, values]) => values.some(value => (product.facets[name] || []).includes(value)));
        });
        const pages = Math.max(1, Math.ceil(matches.length / pageSize));
        pageNumber = Math.min(pageNumber, pages);
        const first = (pageNumber - 1) * pageSize;
        for (const image of lazyImages) if (imageObserver) imageObserver.unobserve(image);
        lazyImages.clear();
        const fragment = document.createDocumentFragment();
        for (const product of matches.slice(first, first + pageSize)) fragment.append(card(product));
        results.replaceChildren(fragment);
        if (!imageObserver) for (const image of lazyImages) loadImage(image);
        feedback.textContent = matches.length === 1 ? '1 producto' : `${matches.length.toLocaleString('es')} productos`;
        if (!matches.length) feedback.textContent = 'No hay productos con esa búsqueda y esos filtros.';
        pagination.hidden = pages < 2;
        previous.disabled = pageNumber === 1;
        next.disabled = pageNumber === pages;
        position.textContent = `Página ${pageNumber} de ${pages}`;
        save(active);
    }

    const update = () => { pageNumber = 1; render(); };
    search.addEventListener('input', update);
    filters.addEventListener('change', update);
    form.addEventListener('submit', event => { event.preventDefault(); update(); });
    form.addEventListener('reset', () => setTimeout(update, 0));
    previous.addEventListener('click', () => { pageNumber -= 1; render(); feedback.focus(); });
    next.addEventListener('click', () => { pageNumber += 1; render(); feedback.focus(); });
    window.addEventListener('popstate', () => { restore(); render(); });
    restore();
    render();
})();
