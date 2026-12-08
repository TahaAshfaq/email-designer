/**
 * Script + styles injected into the editable preview iframe. It talks to the editor
 * through postMessage:
 *   iframe -> parent: {aed:"select", id} {aed:"edit", path, value} {aed:"set", items:[{path, value}]} {aed:"remove", path} {aed:"height", h}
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
    #aed-pop{position:absolute;z-index:2147483647;width:300px;box-sizing:border-box;padding:12px;border-radius:12px;background:#fff;border:1px solid #e4e4e7;box-shadow:0 12px 32px -8px rgba(0,0,0,.25),0 2px 6px rgba(0,0,0,.06);font:13px/1.4 Inter,system-ui,sans-serif;color:#18181b;text-align:left;}
    #aed-pop .t{font-weight:600;font-size:12px;color:#52525b;margin:0 0 8px;display:flex;justify-content:space-between;align-items:center;}
    #aed-pop label{display:block;font-size:11.5px;font-weight:500;color:#52525b;margin:8px 0 4px;}
    #aed-pop input{width:100%;box-sizing:border-box;height:32px;padding:0 10px;border:1px solid #e4e4e7;border-radius:8px;font:13px Inter,system-ui,sans-serif;color:#18181b;outline:none;}
    #aed-pop input:focus{border-color:#818cf8;box-shadow:0 0 0 3px rgba(99,102,241,.15);}
    #aed-pop .row{display:flex;gap:6px;justify-content:flex-end;margin-top:12px;}
    #aed-pop button{height:30px;padding:0 12px;border-radius:8px;border:0;font:500 12.5px Inter,system-ui,sans-serif;cursor:pointer;}
    #aed-pop .ok{background:#18181b;color:#fff;}
    #aed-pop .rm{background:transparent;color:#dc2626;margin-right:auto;}
    #aed-pop .rm:hover{background:#fef2f2;}
    #aed-pop .hint{font-size:11px;color:#71717a;margin-top:6px;}
    [data-aed-link]{cursor:pointer;}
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
    // ---- in-email popup for links and images ----
    var pop = null;
    function closePop(){ if (pop) { pop.remove(); pop = null; } }
    function field(label, value, ph){
      var l = document.createElement("label"); l.textContent = label;
      var i = document.createElement("input"); i.value = value || ""; i.placeholder = ph || ""; i.spellcheck = false;
      pop.appendChild(l); pop.appendChild(i); return i;
    }
    function openPop(anchor, title, build){
      closePop();
      pop = document.createElement("div"); pop.id = "aed-pop";
      var t = document.createElement("div"); t.className = "t"; t.textContent = title; pop.appendChild(t);
      var api = build();
      var row = document.createElement("div"); row.className = "row";
      if (api.remove) { var rm = document.createElement("button"); rm.className = "rm"; rm.textContent = api.removeLabel || "Remove"; rm.onclick = function(){ api.remove(); closePop(); }; row.appendChild(rm); }
      var ok = document.createElement("button"); ok.className = "ok"; ok.textContent = "Done"; ok.onclick = function(){ api.save(); closePop(); }; row.appendChild(ok);
      pop.appendChild(row);
      if (api.hint) { var h = document.createElement("div"); h.className = "hint"; h.textContent = api.hint; pop.appendChild(h); }
      pop.addEventListener("keydown", function(e){
        if (e.key === "Enter") { e.preventDefault(); api.save(); closePop(); }
        if (e.key === "Escape") { e.preventDefault(); closePop(); }
        e.stopPropagation();
      });
      document.body.appendChild(pop);
      var r = anchor.getBoundingClientRect();
      var left = Math.min(Math.max(8, r.left + scrollX + r.width / 2 - 150), document.documentElement.clientWidth - 308);
      pop.style.left = left + "px";
      pop.style.top = (r.bottom + scrollY + 8) + "px";
      var first = pop.querySelector("input"); if (first) { first.focus(); first.select(); }
    }
    function linkPop(el){
      var path = el.getAttribute("data-aed-link");
      var labelEl = el.querySelector(".aed-edit");
      var target = el.closest("a") || el;
      openPop(target, "Link", function(){
        var label = field("Text", labelEl ? labelEl.textContent : "");
        var url = field("URL", el.getAttribute("data-aed-url"), "https://");
        return {
          save: function(){
            var items = [];
            if (labelEl && label.value.trim() && label.value !== labelEl.textContent) items.push({path: path + ".label", value: label.value.trim()});
            if (url.value !== el.getAttribute("data-aed-url")) items.push({path: path + ".url", value: url.value.trim()});
            if (items.length) post({aed:"set", items: items});
          },
          remove: el.getAttribute("data-aed-req") === "1" ? null : function(){ post({aed:"remove", path: path}); },
          removeLabel: "Remove link",
          hint: "Tip: double-click the text to edit it in place."
        };
      });
    }
    function imagePop(el){
      var path = el.getAttribute("data-aed-image");
      var hrefPath = el.getAttribute("data-aed-href");
      var has = !!el.getAttribute("data-aed-url");
      openPop(el, has ? "Image" : "Add image", function(){
        var url = field("Image URL", el.getAttribute("data-aed-url"), "https://…/image.jpg");
        var href = hrefPath ? field("Link when clicked (optional)", el.getAttribute("data-aed-hrefval"), "https://") : null;
        return {
          save: function(){
            var items = [{path: path, value: url.value.trim() || null}];
            if (href) items.push({path: hrefPath, value: href.value.trim() || null});
            post({aed:"set", items: items});
          },
          remove: has ? function(){ post({aed:"set", items: [{path: path, value: null}]}); } : null,
          removeLabel: "Remove image",
          hint: "Use a public image link (PNG or JPG)."
        };
      });
    }
    document.addEventListener("mousedown", function(e){ if (pop && !pop.contains(e.target)) closePop(); }, true);

    document.addEventListener("click", function(e){
      if (pop && pop.contains(e.target)) return;
      var a = e.target.closest("a"); if (a) e.preventDefault();
      var id = idOf(e.target);
      if (id && id !== selected) { selected = id; place("aed-sel", id); place("aed-hover", null); post({aed:"select", id:id}); }
      var img = e.target.closest("[data-aed-image]");
      if (img) { imagePop(img); return; }
      var lnk = e.target.closest("[data-aed-link]");
      if (lnk && !(editing && lnk.contains(editing))) { linkPop(lnk); return; }
      var ed = e.target.closest(".aed-edit");
      if (ed) startEdit(ed);
      else if (!id) { selected = null; place("aed-sel", null); post({aed:"select", id:null}); }
    }, true);
    document.addEventListener("dblclick", function(e){
      var lnk = e.target.closest("[data-aed-link]");
      if (!lnk) return;
      closePop();
      var ed = lnk.querySelector(".aed-edit");
      if (ed) startEdit(ed);
    }, true);
    document.addEventListener("keydown", function(e){
      // Not typing: pass editor shortcuts (delete section, undo/redo, deselect) up to the editor,
      // since keys pressed after clicking the preview land here, not in the editor window.
      if (!editing) {
        var t = e.target, tag = t && t.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
        var mod = e.metaKey || e.ctrlKey;
        var k = e.key;
        // Ctrl+C/X with text highlighted in the email copies the text, not the section.
        var copyKey = mod && /^[cxv]$/i.test(k) && !(/^[cx]$/i.test(k) && String(window.getSelection() || ""));
        if (k === "Delete" || k === "Backspace" || k === "Escape" || copyKey || (mod && (k === "z" || k === "Z" || k === "y" || k === "Y"))) {
          e.preventDefault();
          post({ aed: "key", key: k, mod: mod, shift: e.shiftKey });
        }
        return;
      }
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
