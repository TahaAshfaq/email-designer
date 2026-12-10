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
    div.aed-edit[contenteditable="true"]:not([data-aed-raw]){white-space:pre-wrap;}
    #aed-fmt{position:absolute;z-index:2147483647;display:flex;align-items:center;gap:2px;padding:4px;border-radius:10px;background:#18181b;box-shadow:0 10px 28px -6px rgba(0,0,0,.35);font:500 12.5px Inter,system-ui,sans-serif;}
    #aed-fmt button{min-width:28px;height:28px;border:0;border-radius:7px;background:transparent;color:#e4e4e7;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;padding:0 6px;font:inherit;}
    #aed-fmt button:hover{background:#3f3f46;color:#fff;}
    #aed-fmt button.on{background:#4f46e5;color:#fff;}
    #aed-fmt .b{font-weight:800;font-size:13.5px;} #aed-fmt .i{font-style:italic;font-family:Georgia,serif;font-size:14px;}
    #aed-fmt .sep{width:1px;height:18px;background:#3f3f46;margin:0 3px;}
    #aed-fmt input{height:28px;width:190px;border:0;border-radius:7px;padding:0 9px;background:#27272a;color:#fff;font:13px Inter,system-ui,sans-serif;outline:none;}
    #aed-fmt input::placeholder{color:#71717a;}
    #aed-fmt .apply{background:#fff;color:#18181b;font-weight:600;padding:0 10px;} #aed-fmt .apply:hover{background:#e4e4e7;color:#18181b;}
    #aed-fmt .danger{color:#fca5a5;} #aed-fmt .danger:hover{background:#7f1d1d;color:#fff;}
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
    #aed-pop .up{width:100%;height:34px;border-radius:8px;border:1.5px dashed #c7d2fe;background:#eef2ff;color:#4338ca;font:600 12.5px Inter,system-ui,sans-serif;cursor:pointer;}
    #aed-pop .up:hover{background:#e0e7ff;} #aed-pop .up:disabled{opacity:.7;cursor:default;}
    #aed-pop .or{font-size:11px;color:#a1a1aa;text-align:center;margin:8px 0 -2px;}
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

    var editing = null, original = null, rich = false, cancelled = false;

    // ---- rich text: HTML back to the markdown-lite the document stores ----
    function toMd(node){
      var out = "";
      node.childNodes.forEach(function(c){
        if (c.nodeType === 3) { out += c.nodeValue.replace(/\\u00a0/g, " "); return; }
        if (c.nodeType !== 1) return;
        // Styled lists: decoration is skipped, an icon marker is part of its item's text.
        if (c.hasAttribute("data-aed-skip")) return;
        if (c.hasAttribute("data-aed-prefix")) { out += c.getAttribute("data-aed-prefix") + " "; return; }
        if (c.hasAttribute("data-aed-li")) { out += "- " + toMd(c).trim() + "\\n"; return; }
        if (c.hasAttribute("data-aed-list")) { out += (out && !/\\n\\n$/.test(out) ? "\\n\\n" : "") + toMd(c) + "\\n"; return; }
        var t = c.tagName, inner = toMd(c);
        if (t === "BR") out += "\\n";
        else if (t === "STRONG" || t === "B") out += inner.trim() ? "**" + inner + "**" : inner;
        else if (t === "EM" || t === "I") out += inner.trim() ? "*" + inner + "*" : inner;
        else if (t === "A") { var h = c.getAttribute("href") || ""; out += h && h !== "#" ? "[" + inner + "](" + h + ")" : inner; }
        else if (t === "UL" || t === "OL") out += (out && !/\\n\\n$/.test(out) ? "\\n\\n" : "") + inner + "\\n";
        else if (t === "LI") out += "- " + inner.trim() + "\\n";
        else if (t === "P") out += (out && !/\\n\\n$/.test(out) ? "\\n\\n" : "") + inner + "\\n\\n";
        else if (t === "DIV") out += (out && !/\\n$/.test(out) ? "\\n" : "") + inner;
        else out += inner;
      });
      return out;
    }

    // ---- format toolbar: bold, italic, link (rich text only) ----
    var fmt = null, savedRange = null;
    function linkAt(){
      var s = getSelection(); if (!s.rangeCount || !editing) return null;
      var n = s.anchorNode; n = n && n.nodeType === 3 ? n.parentNode : n;
      var a = n && n.closest ? n.closest("a") : null;
      return a && editing.contains(a) ? a : null;
    }
    function hideFmt(){ if (fmt) { fmt.remove(); fmt = null; } }
    function placeFmt(rect){
      var w = fmt.offsetWidth;
      var left = Math.min(Math.max(8, rect.left + scrollX + rect.width / 2 - w / 2), document.documentElement.clientWidth - w - 8);
      var top = rect.top + scrollY - fmt.offsetHeight - 8;
      if (top < scrollY + 4) top = rect.bottom + scrollY + 8;
      fmt.style.left = left + "px"; fmt.style.top = top + "px";
    }
    function btn(html, cls, title, fn){
      var b = document.createElement("button"); b.type = "button"; b.className = cls; b.title = title; b.innerHTML = html;
      b.addEventListener("mousedown", function(e){ e.preventDefault(); });
      b.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); fn(); });
      fmt.appendChild(b); return b;
    }
    var LINK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
    function showFmt(){
      // While the link box is open, focus sits in its input: leave the toolbar alone.
      if (fmt && fmt.getAttribute("data-mode") === "link" && fmt.contains(document.activeElement)) return;
      if (!editing || !rich) { hideFmt(); return; }
      var s = getSelection(); if (!s.rangeCount) { hideFmt(); return; }
      var r = s.getRangeAt(0);
      if (!editing.contains(r.commonAncestorContainer)) { hideFmt(); return; }
      var a = linkAt();
      if (r.collapsed && !a) { hideFmt(); return; }
      hideFmt();
      fmt = document.createElement("div"); fmt.id = "aed-fmt"; fmt.setAttribute("data-mode", "tools");
      btn("B", "b" + (document.queryCommandState("bold") ? " on" : ""), "Bold (Ctrl/⌘ B)", function(){ document.execCommand("bold"); showFmt(); });
      btn("I", "i" + (document.queryCommandState("italic") ? " on" : ""), "Italic (Ctrl/⌘ I)", function(){ document.execCommand("italic"); showFmt(); });
      var sep = document.createElement("span"); sep.className = "sep"; fmt.appendChild(sep);
      btn(LINK_SVG + (a ? "Edit link" : "Link"), a ? "on" : "", "Link (Ctrl/⌘ K)", openLinkInput);
      document.body.appendChild(fmt);
      var rect = r.collapsed && a ? a.getBoundingClientRect() : r.getBoundingClientRect();
      placeFmt(rect);
    }
    function openLinkInput(){
      if (!editing) return;
      var s = getSelection(); if (!s.rangeCount) return;
      var a = linkAt();
      if (a && s.getRangeAt(0).collapsed) { var rr = document.createRange(); rr.selectNodeContents(a); s.removeAllRanges(); s.addRange(rr); }
      savedRange = s.getRangeAt(0).cloneRange();
      var rect = savedRange.getBoundingClientRect();
      hideFmt();
      fmt = document.createElement("div"); fmt.id = "aed-fmt"; fmt.setAttribute("data-mode", "link");
      var input = document.createElement("input"); input.placeholder = "Paste or type a link"; input.spellcheck = false;
      input.value = a ? a.getAttribute("href") || "" : "";
      fmt.appendChild(input);
      btn("Apply", "apply", "Apply link", function(){ applyLink(input.value); });
      if (a) btn("Remove", "danger", "Remove link", function(){ applyLink(""); });
      input.addEventListener("keydown", function(e){
        e.stopPropagation();
        if (e.key === "Enter") { e.preventDefault(); applyLink(input.value); }
        if (e.key === "Escape") { e.preventDefault(); restoreSel(); hideFmt(); showFmt(); }
      });
      document.body.appendChild(fmt);
      placeFmt(rect);
      input.focus();
    }
    function restoreSel(){
      if (!editing) return;
      editing.focus();
      if (savedRange) { var s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); }
    }
    function applyLink(url){
      url = (url || "").trim();
      if (url && !/^(https?:|mailto:|tel:|#|\\{\\{)/i.test(url)) url = /^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$/i.test(url) ? "mailto:" + url : "https://" + url;
      restoreSel();
      if (url) document.execCommand("createLink", false, url); else document.execCommand("unlink");
      hideFmt();
      savedRange = null;
      showFmt();
    }
    document.addEventListener("selectionchange", function(){ if (editing && rich) showFmt(); });
    function startEdit(el){
      if (editing === el) return;
      if (editing) editing.blur();
      editing = el;
      original = el.getAttribute("data-aed-raw");
      // Rich text (paragraphs, lists, links) stays formatted while editing; plain fields edit as text.
      rich = original !== null;
      if (!rich) original = el.textContent;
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
        // Upload from the computer (the frame shares the editor's origin, so /api/upload works here).
        var up = document.createElement("button"); up.type = "button"; up.className = "up"; up.textContent = has ? "Upload a new image" : "Upload an image";
        var file = document.createElement("input"); file.type = "file"; file.accept = "image/png,image/jpeg,image/gif,image/webp"; file.style.display = "none";
        var status = document.createElement("div"); status.className = "hint";
        up.onclick = function(){ file.click(); };
        file.onchange = function(){
          var f = file.files && file.files[0]; if (!f) return;
          up.disabled = true; up.textContent = "Uploading…"; status.textContent = "";
          var fd = new FormData(); fd.append("file", f);
          fetch("/api/upload", { method: "POST", body: fd }).then(function(r){ return r.json().then(function(j){ return { ok: r.ok, j: j }; }); }).then(function(res){
            if (!res.ok || !res.j.url) throw new Error(res.j.error || "Upload failed");
            post({aed:"set", items: [{path: path, value: res.j.url}]});
            closePop();
          }).catch(function(err){ up.disabled = false; up.textContent = "Try again"; status.textContent = err.message; status.style.color = "#dc2626"; });
        };
        pop.appendChild(up); pop.appendChild(file); pop.appendChild(status);
        var or = document.createElement("div"); or.className = "or"; or.textContent = "or paste a link"; pop.appendChild(or);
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
          hint: "PNG, JPG, GIF or WebP, up to 2 MB."
        };
      });
    }
    document.addEventListener("mousedown", function(e){ if (pop && !pop.contains(e.target)) closePop(); }, true);

    document.addEventListener("click", function(e){
      if (pop && pop.contains(e.target)) return;
      if (fmt && fmt.contains(e.target)) return;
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
      var m = e.metaKey || e.ctrlKey, key = e.key.toLowerCase();
      if (rich && m && key === "b") { e.preventDefault(); document.execCommand("bold"); showFmt(); return; }
      if (rich && m && key === "i") { e.preventDefault(); document.execCommand("italic"); showFmt(); return; }
      if (rich && m && key === "k") { e.preventDefault(); openLinkInput(); return; }
      if (e.key === "Escape") { cancelled = true; editing.blur(); e.preventDefault(); }
      else if (e.key === "Enter" && (!multiline || m)) { editing.blur(); e.preventDefault(); }
      // In rich text, Enter is a line break; two make a new paragraph.
      else if (e.key === "Enter" && rich) { e.preventDefault(); document.execCommand("insertLineBreak"); }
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
      // Moving into the link box keeps the edit open.
      if (fmt && e.relatedTarget && fmt.contains(e.relatedTarget)) return;
      hideFmt();
      el.removeAttribute("contenteditable");
      var wasRich = rich;
      editing = null; rich = false;
      if (cancelled) {
        cancelled = false;
        if (wasRich) post({aed:"rerender"}); else el.textContent = original;
        return;
      }
      var value = wasRich ? toMd(el) : el.innerText;
      value = value.replace(/\\u00a0/g, " ");
      if (el.tagName !== "DIV") value = value.replace(/\\n/g, " ").trim();
      else value = value.replace(/[ \\t]+\\n/g, "\\n").replace(/\\n{3,}/g, "\\n\\n").trim();
      if (value !== original) post({aed:"edit", path: el.getAttribute("data-aed-path"), value: value});
      else if (wasRich) post({aed:"rerender"});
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
