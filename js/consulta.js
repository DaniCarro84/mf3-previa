(() => {
    const field = document.querySelector('#contact-form textarea[name="comment"]');
    if (!field || field.value) return;
    const params = new URLSearchParams(location.search);
    const product = (params.get('producto') || '').trim().slice(0, 180);
    const reference = (params.get('referencia') || '').trim().slice(0, 64);
    if (!product) return;
    field.value = 'Consulta sobre ' + product + (reference ? ' (ref. ' + reference + ')' : '') + '.\n\n';
})();
