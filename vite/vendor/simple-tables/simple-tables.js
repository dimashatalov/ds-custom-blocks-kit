/*! Simple Tables 2.0.0 | Copyright 2026 Shatalov Dmytro | ISC License */
!function(t, e) {
    "object" == typeof exports && "object" == typeof module ? module.exports = e() : "function" == typeof define && define.amd ? define([], e) : "object" == typeof exports ? exports.SimpleTables = e() : t.SimpleTables = e();
}(self, () => (() => {
    "use strict";
    var t = {
        d: (e, a) => {
            for (var s in a) t.o(a, s) && !t.o(e, s) && Object.defineProperty(e, s, {
                enumerable: !0,
                get: a[s]
            });
        },
        o: (t, e) => Object.prototype.hasOwnProperty.call(t, e),
        r: t => {
            "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(t, Symbol.toStringTag, {
                value: "Module"
            }), Object.defineProperty(t, "__esModule", {
                value: !0
            });
        }
    }, e = {};
    t.r(e), t.d(e, {
        default: () => y
    });
    class a {
        constructor() {
            this.args = {};
        }
        applySettings(t) {
            for (let e in t) this.set(e, t[e]);
        }
        set(t, e) {
            this.args[t] = e;
        }
        get(t) {
            return void 0 !== this.args[t] && this.args[t];
        }
    }
    class s extends a {
        constructor(t) {
            super(), this.app = t;
        }
        getAjaxUrl() {
            const t = this.app.get("ajax_url"), e = this.app.get("ajax_vars"), a = new URL(t, window.location.origin);
            return Object.entries(e).forEach(([t, e]) => {
                a.searchParams.append(t, e);
            }), a.searchParams.append("_ts", Date.now()), a.toString();
        }
        async loadData() {
            try {
                const t = await fetch(this.getAjaxUrl(), {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json"
                    }
                });
                if (!t.ok) throw new Error(`HTTP error! Status: ${t.status}`);
                return await t.json();
            } catch (t) {
                return console.error("Error in loadData:", t), null;
            }
        }
    }
    class i extends a {
        constructor(t) {
            super(), this.app = t, this.states = [ "pending", "loading", "error", "loaded" ];
        }
        update(t) {
            let e = this.app.get("target");
            for (let t = 0; t < this.states.length; t++) e.classList.remove("st-" + this.states[t]);
            e.classList.add("st-" + t);
        }
    }
    class r {
        constructor(t) {
            this.title = "No title", this.processData(t);
        }
        processData(t) {
            t.title && (this.title = t.title), t.display && (this.display = t.display);
        }
        getTitle() {
            return this.title;
        }
        setTitle(t) {
            this.title = t;
        }
        getDisplay() {
            return this.display;
        }
    }
    class n extends a {
        constructor(t) {
            super(), this.app = t;
        }
        computeCols(t) {
            let e = [];
            for (let a = 0; a < t.length; a++) {
                let s = new r(t[a]);
                e.push(s);
            }
            return e;
        }
    }
    class o extends a {
        constructor(t) {
            super(), this.app = t, this.data = [], this.current_payload = !1, this.search = "", 
            this.sort_key = !1, this.sort_direction = "asc", this.sort_callback = !1, this.filter_callback = !1, 
            this.page = 1;
        }
        toPositiveInt(t, e) {
            const a = parseInt(t, 10);
            return !Number.isFinite(a) || a < 1 ? e : a;
        }
        toNonNegativeInt(t, e) {
            const a = parseInt(t, 10);
            return !Number.isFinite(a) || a < 0 ? e : a;
        }
        getItemsPerPage() {
            let t = this.toPositiveInt(this.app.get("items_per_page"), 12);
            return t < 1 && (t = 1), t;
        }
        getIdField() {
            let t = this.app.get("sync_id_field");
            return t || (t = "id"), t;
        }
        getUpdatedField() {
            let t = this.app.get("sync_updated_field");
            return t || (t = "updated_at"), t;
        }
        normalizeResponse(t) {
            let e = [];
            return Array.isArray(t) ? e = t : t && Array.isArray(t.data) && (e = t.data), {
                data: e,
                pagination: this.normalizePagination(t, e.length),
                raw: t
            };
        }
        normalizePagination(t, e) {
            let a = this.toPositiveInt(this.page, 1), s = this.getItemsPerPage(), i = this.toNonNegativeInt(e, 0), r = 1, n = !1, o = !1;
            return t && "object" == typeof t && !Array.isArray(t) && (n = t, o = t.pagination), 
            o && "object" == typeof o && (a = this.toPositiveInt(o.page, a), s = this.toPositiveInt(o.items_per_page, s), 
            s = this.toPositiveInt(o.per_page, s), i = this.toNonNegativeInt(o.total_items, i), 
            i = this.toNonNegativeInt(o.total, i), r = this.toPositiveInt(o.total_pages, r)), 
            n && (a = this.toPositiveInt(n.page, a), s = this.toPositiveInt(n.items_per_page, s), 
            s = this.toPositiveInt(n.per_page, s), i = this.toNonNegativeInt(n.total_items, i), 
            i = this.toNonNegativeInt(n.total, i), r = this.toPositiveInt(n.total_pages, r)), 
            r < 1 && (r = 1), i > 0 && s > 0 && (r = Math.max(r, Math.ceil(i / s))), a > r && (a = r), 
            a < 1 && (a = 1), this.page = a, {
                page: a,
                items_per_page: s,
                total_items: i,
                total_pages: r
            };
        }
        setData(t) {
            Array.isArray(t) ? this.data = t.slice() : this.data = [], this.app.set("data", this.data);
        }
        replaceDataFromResponse(t) {
            const e = this.normalizeResponse(t);
            return this.setData(e.data), e;
        }
        getData() {
            return this.data;
        }
        setSearch(t) {
            this.search = !1 !== t && null != t ? String(t) : "";
        }
        setSort(t, e = "asc", a = !1) {
            this.sort_key = t, this.sort_direction = "desc" === e ? "desc" : "asc", this.sort_callback = "function" == typeof a && a;
        }
        setFilterCallback(t) {
            this.filter_callback = "function" == typeof t && t;
        }
        setPage(t) {
            this.page = this.toPositiveInt(t, this.page);
        }
        getPage() {
            return this.page;
        }
        getValueByPath(t, e) {
            if (!t || !e) return;
            if ("string" != typeof e) return;
            const a = e.split(".");
            let s = t;
            for (let t = 0; t < a.length; t++) {
                const e = a[t];
                if (!s || "object" != typeof s || !(e in s)) return;
                s = s[e];
            }
            return s;
        }
        normalizeComparable(t) {
            if (null == t) return "";
            if ("number" == typeof t) return t;
            if ("boolean" == typeof t) return t ? 1 : 0;
            if ("string" == typeof t) {
                const e = Number(t);
                return "" !== t.trim() && Number.isFinite(e) ? e : t.toLowerCase();
            }
            return String(t).toLowerCase();
        }
        applyFilter(t) {
            return "function" != typeof this.filter_callback ? t : t.filter(t => {
                try {
                    return this.filter_callback(t, this.data);
                } catch (t) {
                    return console.error("SimpleTables filter callback error:", t), !0;
                }
            });
        }
        applySearch(t) {
            const e = this.search.toLowerCase().trim();
            return e ? t.filter(t => {
                if (null == t) return !1;
                try {
                    const a = JSON.stringify(t);
                    return String(a).toLowerCase().includes(e);
                } catch (t) {
                    return !1;
                }
            }) : t;
        }
        applySort(t) {
            if ("function" == typeof this.sort_callback) try {
                return t.slice().sort((t, e) => {
                    const a = this.sort_callback(t, e, this.sort_direction);
                    return "desc" === this.sort_direction ? -1 * a : a;
                });
            } catch (e) {
                return console.error("SimpleTables sort callback error:", e), t;
            }
            if (!this.sort_key) return t;
            const e = "desc" === this.sort_direction ? -1 : 1;
            return t.slice().sort((t, a) => {
                const s = this.normalizeComparable(this.getValueByPath(t, this.sort_key)), i = this.normalizeComparable(this.getValueByPath(a, this.sort_key));
                return s > i ? 1 * e : s < i ? -1 * e : 0;
            });
        }
        buildSyncPayload() {
            let t = this.getData().slice();
            t = this.applyFilter(t), t = this.applySearch(t), t = this.applySort(t);
            const e = this.getItemsPerPage(), a = t.length, s = Math.max(1, Math.ceil(a / e));
            this.page > s && (this.page = s), this.page < 1 && (this.page = 1);
            const i = (this.page - 1) * e, r = i + e, n = {
                data: t.slice(i, r),
                all_data: t,
                raw: t,
                pagination: {
                    page: this.page,
                    items_per_page: e,
                    total_items: a,
                    total_pages: s
                }
            };
            return this.current_payload = n, n;
        }
        buildAjaxPayload(t) {
            const e = this.normalizeResponse(t);
            this.setData(e.data), this.page = e.pagination.page;
            const a = {
                data: e.data,
                all_data: e.data,
                raw: e.raw,
                pagination: e.pagination
            };
            return this.current_payload = a, a;
        }
        hasItemId(t, e) {
            return !(!t || "object" != typeof t) && void 0 !== t[e] && null !== t[e] && "" !== t[e];
        }
        getNormalizedId(t) {
            return "number" == typeof t ? t : String(t);
        }
        hasChangedItem(t, e, a) {
            if (a && this.hasItemId(t, a) && this.hasItemId(e, a)) return String(t[a]) !== String(e[a]);
            try {
                return JSON.stringify(t) !== JSON.stringify(e);
            } catch (t) {
                return !0;
            }
        }
        syncWithResponse(t) {
            const e = this.normalizeResponse(t), a = Array.isArray(e.data) ? e.data : [], s = this.getIdField(), i = this.getUpdatedField();
            let r = !0;
            for (let t = 0; t < a.length; t++) if (!this.hasItemId(a[t], s)) {
                r = !1;
                break;
            }
            if (r) for (let t = 0; t < this.data.length; t++) if (!this.hasItemId(this.data[t], s)) {
                r = !1;
                break;
            }
            if (!r) {
                let t = !1;
                try {
                    t = JSON.stringify(this.data) !== JSON.stringify(a);
                } catch (e) {
                    t = !0;
                }
                return t && this.setData(a), {
                    changed: t,
                    added: 0,
                    updated: 0,
                    removed: 0
                };
            }
            const n = new Map;
            for (let t = 0; t < this.data.length; t++) {
                const e = this.data[t], a = this.getNormalizedId(e[s]);
                n.set(a, e);
            }
            const o = [];
            let l = 0, p = 0;
            for (let t = 0; t < a.length; t++) {
                const e = a[t], r = this.getNormalizedId(e[s]), h = n.get(r);
                h ? (this.hasChangedItem(h, e, i) ? (p++, o.push(e)) : o.push(h), n.delete(r)) : (l++, 
                o.push(e));
            }
            const h = n.size, d = l > 0 || p > 0 || h > 0;
            return d && this.setData(o), {
                changed: d,
                added: l,
                updated: p,
                removed: h
            };
        }
        removeItemById(t) {
            const e = this.getIdField(), a = this.getNormalizedId(t);
            let s = !1;
            if (this.data = this.data.filter(t => !t || "object" != typeof t || (void 0 === t[e] || (this.getNormalizedId(t[e]) !== a || (s = !0, 
            !1)))), s && this.app.set("data", this.data), s && this.current_payload && Array.isArray(this.current_payload.data) && (this.current_payload.data = this.current_payload.data.filter(t => !t || "object" != typeof t || (void 0 === t[e] || this.getNormalizedId(t[e]) !== a)), 
            this.current_payload.pagination && "object" == typeof this.current_payload.pagination)) {
                const t = this.toNonNegativeInt(this.current_payload.pagination.total_items, this.current_payload.data.length);
                this.current_payload.pagination.total_items = Math.max(0, t - 1);
                const e = this.toPositiveInt(this.current_payload.pagination.items_per_page, this.getItemsPerPage());
                this.current_payload.pagination.total_pages = Math.max(1, Math.ceil(this.current_payload.pagination.total_items / e)), 
                this.current_payload.pagination.page > this.current_payload.pagination.total_pages && (this.current_payload.pagination.page = this.current_payload.pagination.total_pages, 
                this.page = this.current_payload.pagination.page);
            }
            return s;
        }
        getCurrentPayload() {
            return this.current_payload;
        }
    }
    class l extends a {
        constructor() {
            super(), this.html = "";
        }
        draw() {
            return this.html;
        }
    }
    class p extends l {
        constructor(t) {
            super(), this.applySettings(t);
        }
        draw() {
            return this.html = document.createElement("div"), this.html.classList.add("st-header-cell"), 
            this.html.innerHTML = '<div class="st-header-cell__inner">' + this.get("label") + "</div>", 
            this.html;
        }
    }
    class h extends l {
        constructor() {
            super(), this.html = !1;
        }
        draw() {
            return this.html = document.createElement("div"), this.html.classList.add("st-header"), 
            this.drawContent(), this.html;
        }
        drawContent() {
            let t = this.get("cols");
            this.cells = [], this.html.innerHTML = "";
            for (let e = 0; e < t.length; e++) {
                let a = t[e].getTitle(), s = new p({
                    label: a
                });
                this.cells.push(s), this.html.appendChild(s.draw());
            }
        }
    }
    class d extends l {
        constructor(t) {
            super(), this.applySettings(t);
        }
        draw() {
            return this.html = document.createElement("div"), this.html.classList.add("st-cell"), 
            this.html.appendChild(this.drawContent(this.get("data"))), this.html;
        }
        update(t) {
            this.html.innerHTML = "", this.html.appendChild(this.drawContent(t));
        }
        drawContent(t) {
            let e = document.createElement("div");
            e.classList.add("st-cell__wrapper");
            let a = this.get("col").getDisplay(), s = "";
            return "string" == typeof a ? s = t[a] : "function" == typeof a && (s = a(t, this.get("all_data"))), 
            e.innerHTML = s, e;
        }
    }
    class c extends l {
        constructor(t) {
            super(), this.applySettings(t);
        }
        draw() {
            return this.html = document.createElement("div"), this.html.classList.add("st-row"), 
            this.html.appendChild(this.drawContent(this.get("data"))), this.html;
        }
        update(t) {
            this.html.innerHTML = "", this.html.appendChild(this.drawContent(t));
        }
        drawContent(t) {
            let e = document.createElement("div");
            e.classList.add("st-row__cells");
            let a = this.get("cols");
            for (let s = 0; s < a.length; s++) {
                let i = new d({
                    col: a[s],
                    data: t,
                    all_data: this.get("all_data")
                });
                e.appendChild(i.draw());
            }
            return e;
        }
    }
    class g extends l {
        constructor(t) {
            super(), this.applySettings(t);
        }
        draw() {
            return this.html = document.createElement("div"), this.html.classList.add("st-content"), 
            this.html.appendChild(this.drawContent([], [])), this.html;
        }
        update(t) {
            this.html.innerHTML = "";
            let e = [], a = [];
            t && Array.isArray(t.data) && (e = t.data), a = t && Array.isArray(t.all_data) ? t.all_data : e, 
            this.html.appendChild(this.drawContent(e, a));
        }
        drawContent(t, e) {
            let a = document.createElement("div");
            if (a.classList.add("ds-content__rows"), !Array.isArray(t) || t.length < 1) {
                a.classList.add("st-content-empty");
                let t = this.get("empty_message");
                a.innerHTML = 0 == t ? "No data" : t;
            } else {
                a.innerHTML = "";
                for (let s = 0; s < t.length; s++) {
                    let i = new c({
                        data: t[s],
                        cols: this.get("cols"),
                        all_data: e
                    });
                    a.appendChild(i.draw());
                }
            }
            return a;
        }
    }
    class u extends l {
        constructor(t) {
            super(), this.applySettings(t), this.pagination = !1;
        }
        draw() {
            return this.html = document.createElement("div"), this.html.classList.add("st-pagination"), 
            this.html.classList.add("st-pagination-hidden"), this.html.addEventListener("click", t => {
                this.handleClick(t);
            }), this.html;
        }
        update(t) {
            t && t.pagination ? this.pagination = t.pagination : this.pagination = !1, this.drawContent();
        }
        createButton(t, e, a = !1, s = !1) {
            const i = document.createElement("button");
            return i.type = "button", i.classList.add("st-pagination__button"), i.innerHTML = t, 
            a && i.classList.add("is-active"), s ? i.setAttribute("disabled", "disabled") : i.setAttribute("data-page", e), 
            i;
        }
        drawContent() {
            const t = this.get("app");
            if (!this.html) return !1;
            if (!this.pagination || parseInt(this.pagination.total_pages, 10) <= 1) return this.html.classList.add("st-pagination-hidden"), 
            this.html.innerHTML = "", !1;
            const e = parseInt(this.pagination.page, 10) || 1, a = parseInt(this.pagination.total_pages, 10) || 1, s = parseInt(this.pagination.total_items, 10) || 0;
            this.html.classList.remove("st-pagination-hidden"), this.html.innerHTML = "";
            const i = document.createElement("div");
            i.classList.add("st-pagination__info"), i.innerHTML = "Page " + e + " / " + a + " (" + s + ")";
            const r = document.createElement("div");
            r.classList.add("st-pagination__controls"), r.appendChild(this.createButton("Prev", e - 1, !1, e <= 1));
            let n = Math.max(1, e - 2), o = Math.min(a, n + 5 - 1);
            n = Math.max(1, o - 5 + 1);
            for (let t = n; t <= o; t++) r.appendChild(this.createButton(t, t, t === e, !1));
            r.appendChild(this.createButton("Next", e + 1, !1, e >= a)), this.html.appendChild(i), 
            this.html.appendChild(r), t && "function" == typeof t.set_page && this.html.setAttribute("data-has-pagination", "1");
        }
        handleClick(t) {
            const e = t.target.closest("[data-page]");
            if (!e) return !1;
            const a = parseInt(e.getAttribute("data-page"), 10);
            if (!Number.isFinite(a) || a < 1) return !1;
            const s = this.get("app");
            return !(!s || "function" != typeof s.set_page || (s.set_page(a), 0));
        }
    }
    class m extends a {
        constructor(t) {
            super(), this.app = t, this.header = new h, this.content = new g, this.pagination = new u({
                app: this.app
            });
        }
        build() {
            if (!this.app.get("target")) return !1;
            this.html = document.createElement("div"), this.html.classList.add("simple-table"), 
            this.header.set("cols", this.app.get("cols")), this.content.set("cols", this.app.get("cols")), 
            this.content.set("empty_message", this.app.get("empty_message")), this.html.innerHTML = "", 
            this.html.appendChild(this.header.draw()), this.html.appendChild(this.content.draw()), 
            this.html.appendChild(this.pagination.draw()), this.app.get("target").innerHTML = "", 
            this.app.get("target").appendChild(this.html);
        }
        update(t) {
            this.content.update(t), this.pagination.update(t);
        }
    }
    class _ extends a {
        constructor(t) {
            super(), this.app = t, this.sync_interval_timer = !1, this.sync_request_in_progress = !1, 
            this.ajax_sync_data_loaded = !1;
        }
        setupDefaults() {
            this.app.get("cols") || this.app.set("cols", []), this.app.get("ajax_vars") || this.app.set("ajax_vars", {}), 
            this.app.get("items_per_page") || this.app.set("items_per_page", 12), this.app.get("page") || this.app.set("page", 1), 
            this.app.get("sync_id_field") || this.app.set("sync_id_field", "id"), this.app.get("sync_updated_field") || this.app.set("sync_updated_field", "updated_at"), 
            this.app.get("sync_interval") || this.app.set("sync_interval", 0), !1 === this.app.get("ajax_sync_mode") && this.app.set("ajax_sync_mode", !1);
        }
        setupInitialState() {
            this.app.set("cols", this.app.ColService.computeCols(this.app.get("cols") || [])), 
            this.app.DataService.setPage(this.app.get("page"));
        }
        isAjaxSyncMode() {
            const t = this.app.get("ajax_sync_mode");
            return !0 === t || 1 === t || "1" === t;
        }
        setAjaxVars(t, e = !1) {
            this.app.set("ajax_vars", t), this.isAjaxSyncMode() && this.applyAjaxVarsToLocalState(t), 
            this.isAjaxSyncMode() && !0 === e && (this.ajax_sync_data_loaded = !1);
        }
        applyAjaxVarsToLocalState(t) {
            if (!t || "object" != typeof t) return !1;
            void 0 !== t.search_string ? this.app.DataService.setSearch(t.search_string) : void 0 !== t.search ? this.app.DataService.setSearch(t.search) : void 0 !== t.query && this.app.DataService.setSearch(t.query);
            const e = void 0 !== t.sort_by ? t.sort_by : t.order_by, a = void 0 !== t.sort_dir ? t.sort_dir : t.order;
            if (void 0 !== e && this.app.DataService.setSort(e, a || "asc"), void 0 !== t.page && this.app.DataService.setPage(t.page), 
            void 0 !== t.per_page) {
                const e = parseInt(t.per_page, 10);
                Number.isFinite(e) && e > 0 && this.app.set("items_per_page", e);
            } else if (void 0 !== t.items_per_page) {
                const e = parseInt(t.items_per_page, 10);
                Number.isFinite(e) && e > 0 && this.app.set("items_per_page", e);
            }
            const s = this.app.get("ajax_sync_filter");
            return "function" == typeof s && this.app.DataService.setFilterCallback((e, a) => s(e, t, a)), 
            !0;
        }
        getAjaxVars() {
            const t = this.app.get("ajax_vars");
            return t && "object" == typeof t ? Object.assign({}, t) : {};
        }
        setPage(t) {
            if (this.app.DataService.setPage(t), this.isAjaxSyncMode()) return void this.renderLocalData();
            let e = this.getAjaxVars();
            e.page = this.app.DataService.getPage(), this.setAjaxVars(e), this.update();
        }
        setItemsPerPage(t) {
            const e = parseInt(t, 10), a = Number.isFinite(e) && e > 0 ? e : 12;
            if (this.app.set("items_per_page", a), this.app.DataService.setPage(1), this.isAjaxSyncMode()) return void this.renderLocalData();
            let s = this.getAjaxVars();
            s.per_page = a, s.page = 1, this.setAjaxVars(s), this.update();
        }
        setSearch(t) {
            if (this.app.DataService.setSearch(t), this.app.DataService.setPage(1), this.isAjaxSyncMode()) return void this.renderLocalData();
            let e = this.getAjaxVars();
            e.search_string = t, e.page = 1, this.setAjaxVars(e), this.update();
        }
        setSort(t, e = "asc", a = !1) {
            if (this.app.DataService.setSort(t, e, a), this.app.DataService.setPage(1), this.isAjaxSyncMode()) return void this.renderLocalData();
            let s = this.getAjaxVars();
            s.sort_by = t, s.sort_dir = e, s.page = 1, this.setAjaxVars(s), this.update();
        }
        setFilterCallback(t) {
            this.app.DataService.setFilterCallback(t), this.isAjaxSyncMode() && (this.app.DataService.setPage(1), 
            this.renderLocalData());
        }
        deleteItem(t) {
            if (!this.app.DataService.removeItemById(t)) return !1;
            if (this.isAjaxSyncMode()) this.renderLocalData(); else {
                const t = this.app.DataService.getCurrentPayload();
                t && this.app.TemplateController.update(t);
            }
            return !0;
        }
        renderLocalData() {
            const t = this.app.DataService.buildSyncPayload();
            return this.app.TemplateController.update(t), t;
        }
        async syncNow() {
            if (this.sync_request_in_progress) return !1;
            this.sync_request_in_progress = !0;
            try {
                const t = await this.app.AjaxService.loadData();
                if (null === t) return !1;
                if (!this.isAjaxSyncMode()) {
                    const e = this.app.DataService.buildAjaxPayload(t);
                    return this.app.TemplateController.update(e), e;
                }
                const e = this.app.DataService.syncWithResponse(t);
                return e.changed && this.renderLocalData(), e;
            } catch (t) {
                return console.error("Error in syncNow:", t), !1;
            } finally {
                this.sync_request_in_progress = !1;
            }
        }
        async reloadData() {
            return this.ajax_sync_data_loaded = !1, this.update();
        }
        startSyncTimer() {
            const t = parseInt(this.app.get("sync_interval"), 10);
            return !(!Number.isFinite(t) || t < 1 || (this.stopSyncTimer(), this.sync_interval_timer = window.setInterval(() => {
                this.syncNow();
            }, t), 0));
        }
        stopSyncTimer() {
            this.sync_interval_timer && (clearInterval(this.sync_interval_timer), this.sync_interval_timer = !1);
        }
        destroy() {
            this.stopSyncTimer(), this.app.get("target") && (this.app.get("target").innerHTML = "");
        }
        async update() {
            try {
                if (this.app.StateService.update("loading"), this.isAjaxSyncMode()) {
                    if (!this.ajax_sync_data_loaded) {
                        const t = await this.app.AjaxService.loadData();
                        if (null === t) return this.app.StateService.update("error"), !1;
                        this.app.DataService.replaceDataFromResponse(t), this.ajax_sync_data_loaded = !0;
                    }
                    const t = this.renderLocalData();
                    return this.app.StateService.update("loaded"), parseInt(this.app.get("sync_interval"), 10) > 0 && !this.sync_interval_timer && this.startSyncTimer(), 
                    t;
                }
                const t = await this.app.AjaxService.loadData();
                if (null === t) return this.app.StateService.update("error"), !1;
                const e = this.app.DataService.buildAjaxPayload(t);
                return this.app.TemplateController.update(e), this.app.StateService.update("loaded"), 
                e;
            } catch (t) {
                return this.app.StateService.update("error"), console.error("Error in update:", t), 
                !1;
            }
        }
    }
    class y extends a {
        constructor(t) {
            super(), this.applySettings(t || {}), this.get("target") && (this.SimpleTableController = new _(this), 
            this.SimpleTableController.setupDefaults(), this.AjaxService = new s(this), this.StateService = new i(this), 
            this.ColService = new n(this), this.DataService = new o(this), this.SimpleTableController.setupInitialState(), 
            this.TemplateController = new m(this), this.TemplateController.build());
        }
        isAjaxSyncMode() {
            return this.SimpleTableController.isAjaxSyncMode();
        }
        set_ajax_vars(t, e = !1) {
            this.SimpleTableController.setAjaxVars(t, e);
        }
        setCols(t) {
            this.set("cols", this.ColService.computeCols(t));
        }
        getAjaxVars() {
            return this.SimpleTableController.getAjaxVars();
        }
        set_page(t) {
            this.SimpleTableController.setPage(t);
        }
        set_items_per_page(t) {
            this.SimpleTableController.setItemsPerPage(t);
        }
        set_search(t) {
            this.SimpleTableController.setSearch(t);
        }
        set_sort(t, e = "asc", a = !1) {
            this.SimpleTableController.setSort(t, e, a);
        }
        set_filter_callback(t) {
            this.SimpleTableController.setFilterCallback(t);
        }
        delete_item(t) {
            return this.SimpleTableController.deleteItem(t);
        }
        async sync_now() {
            return this.SimpleTableController.syncNow();
        }
        async reload_data() {
            return this.SimpleTableController.reloadData();
        }
        start_sync_timer() {
            return this.SimpleTableController.startSyncTimer();
        }
        stop_sync_timer() {
            this.SimpleTableController.stopSyncTimer();
        }
        destroy() {
            this.SimpleTableController.destroy();
        }
        async update() {
            return this.SimpleTableController.update();
        }
    }
    return e;
})());
