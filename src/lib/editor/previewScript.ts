/**
 * Script + styles injected into the editable preview iframe. It talks to the editor
 * through postMessage:
 *   iframe -> parent: {aed:"select", id} {aed:"edit", path, value} {aed:"height", h} {aed:"image", id}
 *   parent -> iframe: {aed:"select", id}
 */
export function previewInjection(labels: Record<string, string>, selectedId: string | null): string {
  const css = `
  <style>
    html,body{margin:0!important;}
    body{cursor:default;}
    .aed-row{position:relative;}
    .aed-edit{outline:none;border-radius:3px;transition:background-color .12s, box-shadow .12s;cursor:text;}
    .aed-edit:hover{background-color:rgba(99,102,241,.08);box-shadow:0 0 0 3px rgba(99,102,241,.08);}
    .aed-edit[contenteditable="true"]{background-color:rgba(99,102,241,.06);box-shadow:0 0 0 2px rgba(99,102,241,.55);cursor:text;}
    div.aed-edit[contenteditable="true"]{white-space:pre-wrap;}
    .aed-ph{cursor:pointer;transition:filter .12s;}
    .aed-ph:hover{filter:brightness(.97);}
    #aed-hover,#aed-sel{position:absolute;pointer-events:none;z-index:2147483646;border-radius:2px;transition:all .12s ease;}
    #aed-hover{box-shadow:inset 0 0 0 1px rgba(99,102,241,.55);}
    #aed-sel{box-shadow:inset 0 0 0 2px #6366F1;}
    #aed-sel .tag,#aed-hover .tag{position:absolute;top:0;left:0;transform:translateY(-100%);font:600 11px/1 Inter,system-ui,sans-serif;letter-spacing:.01em;padding:5px 8px;border-radius:6px 6px 0 0;color:#fff;background:#6366F1;white-space:nowrap;}
    #aed-hover .tag{background:rgba(99,102,241,.75);}
    #aed-sel.top .tag,#aed-hover.top .tag{transform:none;border-radius:0 0 6px 0;}
  </style>`;

  const js = `
  <script>
  (function(){
    var LABELS = ${JSON.stringify(labels).replace(/</g, "\\u003c")};
    var selected = ${JSON.stringify(selectedId)};
    var post = function(m){ m.aed = m.aed; parent.postMessage(m, "*"); };
    function idOf(el){
      while (el && el !== document.body) {
        if (el.className && typeof el.className === "string") {
          var m = el.className.match(/aed-sec-([\\w-]+)/);
          if (m) return m[1];
        }
        el = el.parentElement;
      }
      return null;
    }
    function box(id){
      var els = document.querySelectorAll(".aed-sec-" + CSS.escape(id));
      if (!els.length) return null;
      var r = {t:Infinity,l:Infinity,b:-Infinity,r:-Infinity};
      els.forEach(function(e){ var b = e.getBoundingClientRect(); r.t=Math.min(r.t,b.top); r.l=Math.min(r.l,b.left); r.b=Math.max(r.b,b.bottom); r.r=Math.max(r.r,b.right); });
      return {top:r.t+scrollY,left:r.l+scrollX,width:r.r-r.l,height:r.b-r.t};
    }
    function overlay(name){
      var o = document.getElementById(name);
      if (!o) { o = document.createElement("div"); o.id = name; var t = document.createElement("div"); t.className="tag"; o.appendChild(t); document.body.appendChild(o); }
      return o;
    }
    function place(name, id){
      var o = overlay(name);
      var b = id && box(id);
      if (!b) { o.style.display = "none"; return; }
      o.style.display = "block";
      o.style.top = b.top+"px"; o.style.left = b.left+"px"; o.style.width = b.width+"px"; o.style.height = b.height+"px";
      o.querySelector(".tag").textContent = LABELS[id] || "Section";
      o.classList.toggle("top", b.top < 24);
    }
    var hovered = null;
    document.addEventListener("mousemove", function(e){
      var id = idOf(e.target);
      if (id === hovered) return;
      hovered = id;
      place("aed-hover", id && id !== selected ? id : null);
    });
    document.addEventListener("mouseleave", function(){ hovered = null; place("aed-hover", null); });

    var editing = null, original = null;
    function startEdit(el){
      if (editing === el) return;
      if (editing) editing.blur();
      editing = el;
      original = el.getAttribute("data-aed-raw");
      if (original !== null) { el.textContent = original; } else { original = el.textContent; }
      el.setAttribute("contenteditable", "true");
      el.focus();
      var range = document.createRange(); range.selectNodeContents(el); range.collapse(false);
      var sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    }
    document.addEventListener("click", function(e){
      var a = e.target.closest("a"); if (a) e.preventDefault();
      var ph = e.target.closest(".aed-ph");
      var id = idOf(e.target);
      if (id && id !== selected) { selected = id; place("aed-sel", id); place("aed-hover", null); post({aed:"select", id:id}); }
      if (ph) { post({aed:"image", id:id}); return; }
      var ed = e.target.closest(".aed-edit");
      if (ed) startEdit(ed);
      else if (!id) { selected = null; place("aed-sel", null); post({aed:"select", id:null}); }
    }, true);
    document.addEventListener("keydown", function(e){
      if (!editing) return;
      var multiline = editing.tagName === "DIV";
      if (e.key === "Escape") { editing.textContent = original; editing.blur(); e.preventDefault(); }
      else if (e.key === "Enter" && (!multiline || e.metaKey || e.ctrlKey)) { editing.blur(); e.preventDefault(); }
    });
    document.addEventListener("paste", function(e){
      if (!editing) return;
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData("text/plain");
      document.execCommand("insertText", false, text);
    });
    document.addEventListener("focusout", function(e){
      var el = e.target;
      if (!el.classList || !el.classList.contains("aed-edit")) return;
      el.removeAttribute("contenteditable");
      var value = el.innerText.replace(/\\u00a0/g, " ");
      if (el.tagName !== "DIV") value = value.replace(/\\n/g, " ").trim();
      else value = value.replace(/\\n{3,}/g, "\\n\\n").trim();
      editing = null;
      if (value !== original) post({aed:"edit", path: el.getAttribute("data-aed-path"), value: value});
      else if (el.hasAttribute("data-aed-raw")) post({aed:"rerender"});
    });
    window.addEventListener("message", function(e){
      var d = e.data || {};
      if (d.aed === "select") { selected = d.id; place("aed-sel", d.id); if (d.scroll && d.id) { var b = box(d.id); if (b) post({aed:"scrollTo", top:b.top}); } }
    });
    function reportHeight(){ post({aed:"height", h: document.documentElement.scrollHeight}); place("aed-sel", selected); }
    new ResizeObserver(reportHeight).observe(document.body);
    window.addEventListener("load", reportHeight);
    if (document.fonts) document.fonts.ready.then(reportHeight);
    reportHeight();
  })();
  </script>`;
  return css + js;
}

export function injectPreview(html: string, labels: Record<string, string>, selectedId: string | null): string {
  const inj = previewInjection(labels, selectedId);
  return html.includes("</body>") ? html.replace("</body>", inj + "</body>") : html + inj;
}
