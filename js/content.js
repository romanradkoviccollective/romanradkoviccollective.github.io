/* Loads the editable content (content/*.json, edited in /admin) and puts it into the page.
   If a file or a value is missing, the page simply keeps what is written in its HTML. */
(function () {
  var pages = { "media": "media", "o-nas": "onas", "kontakt": "kontakt", "hudba": "hudba" };
  var base = decodeURIComponent(location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
  var names = ["site"];
  if (pages[base]) names.push(pages[base]);

  var RRC = window.RRC = { content: {} };

  // the files are tiny and local, so they are read before the page is drawn
  names.forEach(function (n) {
    try {
      var x = new XMLHttpRequest();
      x.open("GET", "content/" + n + ".json?v=" + Math.floor(Date.now() / 300000), false);
      x.send();
      if (x.status === 200) RRC.content[n] = JSON.parse(x.responseText);
    } catch (e) {}
  });

  RRC.esc = function (s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  // YouTube link or bare ID -> the 11-character ID ("" if nothing usable)
  RRC.ytId = function (s) {
    s = String(s || "").trim();
    var m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/);
    return m ? m[1] : (/^[\w-]{11}$/.test(s) ? s : "");
  };
  // list of {image: "..."} -> list of relative paths
  RRC.photos = function (list) {
    return (list || []).map(function (p) { return String(p && p.image || "").replace(/^\/+/, ""); }).filter(Boolean);
  };
  // new lines -> <br>
  RRC.plain = function (text) {
    return RRC.esc(String(text || "").trim()).replace(/\s*\n\s*/g, "<br>");
  };
  // paragraphs separated by a blank line -> indented paragraphs; source goes in brackets underneath
  RRC.rich = function (text, source) {
    var paras = String(text || "").split(/\n\s*\n/).map(function (p) { return p.replace(/\s*\n\s*/g, " ").trim(); }).filter(Boolean);
    var html = paras.map(function (p) { return "&emsp;" + RRC.esc(p); }).join("<br>");
    if (source && String(source).trim()) html += "<br><br>(" + RRC.esc(String(source).trim()) + ")";
    return html;
  };

  function get(path) {
    var p = path.split("."), o = RRC.content[p[0]];
    for (var i = 1; o != null && i < p.length; i++) o = o[p[i]];
    return o;
  }

  function apply() {
    // elements marked data-c="file.key"
    document.querySelectorAll("[data-c]").forEach(function (el) {
      var v = get(el.getAttribute("data-c"));
      if (v == null) return;                                   // nothing known: keep the HTML as it is
      var mode = el.getAttribute("data-mode") || "plain";

      if (typeof v === "object") {                             // {text, source}
        el.innerHTML = RRC.rich(v.text, v.source);
        return;
      }
      var str = String(v).trim();
      if (!str) { if (el.hasAttribute("data-optional")) el.hidden = true; return; }
      el.hidden = false;

      var href = null;
      if (mode === "mail") href = "mailto:" + str;
      else if (mode === "tel") href = "tel:" + str.replace(/[^\d+]/g, "");
      else if (mode === "link") href = /^https?:\/\//i.test(str) ? str : null;

      if (mode === "mail" || mode === "tel" || mode === "link") {
        if (!href) return;
        if (el.tagName === "A") { el.href = href; el.textContent = str; }
        else el.innerHTML = '<a href="' + RRC.esc(href) + '">' + RRC.esc(str) + "</a>";
      } else {
        el.innerHTML = mode === "rich" ? RRC.rich(str) : RRC.plain(str);
      }
      var t = +el.getAttribute("data-trail") || 0;             // extra empty lines after the text
      while (t-- > 0) el.insertAdjacentHTML("beforeend", "<br>");
    });

    // footer: links and the copyright line (found by the link text Facebook / Bandcamp / Instagram)
    var s = RRC.content.site;
    if (s) {
      document.querySelectorAll("footer a").forEach(function (a) {
        var k = a.textContent.trim().toLowerCase();
        if (typeof s[k] === "string" && /^https?:\/\//i.test(s[k])) a.href = s[k];
      });
      var p = document.querySelector("footer p");
      if (s.copyright && p && p.firstChild && p.firstChild.nodeType === 3) p.firstChild.nodeValue = s.copyright + " ";
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply);
  else apply();
})();
