/* SMI Funds site runtime: renders page templates and runs page logic. */
(function () {
  var root, tpl, comp;
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    var next = typeof p === 'function' ? p(this.state) : p;
    this.state = Object.assign({}, this.state, next);
    render();
  };
  DCLogic.prototype.renderVals = function () { return {}; };
  window.DCLogic = DCLogic;

  var HOLE = /\{\{([^}]+)\}\}/g;
  function single(s) { var m = (s || '').trim().match(/^\{\{([^}]+)\}\}$/); return m ? m[1] : null; }
  function get(path, sc) {
    if (path == null) return undefined;
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    var parts = path.split('.');
    var v = Object.prototype.hasOwnProperty.call(sc.locals, parts[0]) ? sc.locals[parts[0]] : sc.vals[parts[0]];
    for (var i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function sub(str, sc) { return str.replace(HOLE, function (m, p) { var v = get(p, sc); return v == null ? '' : String(v); }); }

  function renderNodes(nodes, sc, out) { for (var i = 0; i < nodes.length; i++) renderNode(nodes[i], sc, out); }
  function renderNode(n, sc, out) {
    if (n.nodeType === 3) { out.appendChild(document.createTextNode(sub(n.nodeValue, sc))); return; }
    if (n.nodeType !== 1) return;
    if (n.tagName === 'TEMPLATE' && n.hasAttribute('data-sc')) {
      var kind = n.getAttribute('data-sc'), kids = n.content.childNodes;
      if (kind === 'if') { if (get(single(n.getAttribute('value')), sc)) renderNodes(kids, sc, out); }
      else {
        var list = get(single(n.getAttribute('list')), sc) || [], as = n.getAttribute('as');
        list.forEach(function (it) {
          var loc = Object.assign({}, sc.locals); loc[as] = it;
          renderNodes(kids, { vals: sc.vals, locals: loc }, out);
        });
      }
      return;
    }
    var el = document.importNode(n, false);
    var attrs = Array.prototype.slice.call(el.attributes);
    attrs.forEach(function (a) {
      var name = a.name;
      if (name.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
      if (/^on[a-z]+$/i.test(name)) {
        var key = single(a.value);
        if (key) {
          el.removeAttribute(name);
          var fn = get(key, sc);
          if (typeof fn === 'function') el.addEventListener(name.slice(2).toLowerCase(), function (e) { fn(e); });
        }
        return;
      }
      if (a.value.indexOf('{{') > -1) el.setAttribute(name, sub(a.value, sc));
    });
    renderNodes(n.childNodes, sc, el);
    out.appendChild(el);
  }

  function render() {
    if (!tpl || !comp) return;
    var open = Array.prototype.map.call(root.querySelectorAll('details'), function (d) { return d.open; });
    var frag = document.createDocumentFragment();
    renderNodes(tpl.content.childNodes, { vals: comp.renderVals() || {}, locals: {} }, frag);
    root.replaceChildren(frag);
    var ds = root.querySelectorAll('details');
    if (ds.length === open.length) ds.forEach(function (d, i) { d.open = open[i]; });
  }

  window.DCBoot = function (Cls) {
    root = document.getElementById('dc-root');
    tpl = document.getElementById('dc-tpl');
    comp = Cls ? new Cls({}) : null;
    if (comp && tpl) render();
    if (comp && typeof comp.componentDidMount === 'function') comp.componentDidMount();
  };
})();
