(function() {

// \0rolldown/runtime.js
	var __defProp = Object.defineProperty;
	var __esmMin = (fn, res, err) => () => {
		if (err) throw err[0];
		try {
			return fn && (res = fn(fn = 0)), res;
		} catch (e) {
			throw err = [e], e;
		}
	};
	var __exportAll = (all, flags) => {
		let target = Object.setPrototypeOf({}, null);
		for (var name in all) {
			__defProp(target, name, {
				get: all[name],
				enumerable: true
			});
		}
		if (!(flags & 1)) {
			__defProp(target, Symbol.toStringTag, { value: "Module" });
		}
		return flags & 2 ? target : Object.preventExtensions(target);
	};

// game/core.mjs
	const Heist = (() => {
		const defs = [
			["Dois de mim", [
				"##M##",
				"##A##",
				"..F..",
				".#.#.",
				"a.S.."
			]],
			["Por um bigode", [
				"..a##",
				".####",
				"F.SAM",
				".#.##",
				"...##"
			]],
			["Passo em falso", [
				"#...a#",
				"#x##.#",
				"#S#.F.",
				"#.#x#.",
				"#.A.M#"
			]],
			["Um gato a mais", [
				"###M###",
				"###B###",
				"#..F..#",
				"#.#.#.#",
				"a..S.A.",
				"##.###b"
			]],
			["Na ponta das patas", [
				"##M##..",
				"##B##x.",
				"..F..A.",
				"y#.#.#b",
				".#.###.",
				"a..S..."
			]],
			["O beco dobrado", [
				"M##..Fa",
				"B##x###",
				"..#o#..",
				"#.#.#.b",
				"o.A.S.."
			]],
			["Sumiço duplo", [
				"..a#.#M",
				".##.F#B",
				"x#o#...",
				".#.#y#.",
				".S.A.#o",
				"##.##.b"
			]],
			["A hora azul", [
				"##M#..c",
				"##C#x##",
				"a..B.##",
				"##x#o..",
				"F..S.#.",
				".##A##y",
				"..o...b"
			]],
			["A última Lua", [
				"c..#M#o",
				"##y#C#.",
				"b#B#..x",
				".A..#.#",
				"x#.#F..",
				"...S##.",
				"o##..ya"
			]]
		];
		let ids = "abc", D = [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
			[0, 0]
		];
		function stage(k, levels = defs) {
			let [name, rows] = levels[k], w = rows[0].length, h = rows.length;
			if (rows.some((r) => r.length != w)) throw Error("map " + k);
			let s = rows.join("");
			return {
				k,
				name,
				rows,
				w,
				h,
				s,
				pads: [...ids].filter((c) => s.includes(c)),
				moon: s.indexOf("M"),
				start: s.indexOf("S"),
				fish: s.indexOf("F"),
				warp: [s.indexOf("o"), s.lastIndexOf("o")]
			};
		}
		const init = (L) => ({
			path: [L.start],
			rs: [],
			fish: false,
			total: 0,
			won: false
		});
		const ticks = (q) => q.path.length - 1;
		const here = (q) => q.path[q.path.length - 1];
		const record = (q, c) => q.rs.find((r) => r.id === c.toLowerCase());
		function gate(q, c, t = ticks(q) + 1) {
			let r = record(q, c);
			return !!r && t >= r.path.length - 1;
		}
		function hazard(c, t) {
			return c === "x" && t % 2 === 1 || c === "y" && t % 2 === 0;
		}
		function near(L, p, d) {
			let x = p % L.w + d[0], y = Math.floor(p / L.w) + d[1];
			return x < 0 || y < 0 || x >= L.w || y >= L.h ? -1 : y * L.w + x;
		}
		function target(L, q, c) {
			return ids.includes(c) && !record(q, c);
		}
		function check(L, q, i, t) {
			let c = L.s[i];
			if (!c || c === "#") return "wall";
			if ("ABC".includes(c) && !gate(q, c, t)) return record(q, c) ? "early" : "key" + c.toLowerCase();
			if (hazard(c, t)) return "laser";
			if (c === "M" && !L.pads.every((id) => gate(q, id, t))) return q.rs.length < L.pads.length ? "locked" : "soon";
			return "";
		}
		const land = (L, p, raw) => {
			if (raw === p) return raw;
			if (L.s[raw] === "o") return L.warp[1 - L.warp.indexOf(raw)];
			const spring = "><v^".indexOf(L.s[raw]);
			return spring < 0 ? raw : near(L, near(L, raw, D[spring]), D[spring]);
		};
		function move(L, q, di) {
			if (q.won) return { error: "done" };
			let p = here(q), to = near(L, p, D[di]), t = ticks(q) + 1;
			let error = di === 4 ? "" : check(L, q, to, t);
			if (error) return { error };
			let i = land(L, p, to), c = L.s[i], take = c === "F" && !q.fish;
			let a = {
				path: [...q.path, i],
				rs: q.rs,
				fish: q.fish || take,
				total: q.total + 1,
				won: c === "M"
			};
			let save = target(L, q, c);
			if (save) {
				a.rs = [...q.rs, {
					id: c,
					path: a.path
				}];
				a.path = [L.start];
			}
			return {
				state: a,
				from: p,
				to: i,
				raw: to,
				save: save ? c : null,
				take,
				di,
				warp: to !== i
			};
		}
		function search(L, q) {
			let p = here(q), t0 = ticks(q), limit = Math.max(0, ...q.rs.map((r) => r.path.length - 1));
			let queue = [{
				p,
				dirs: [],
				fish: q.fish
			}], seen = /* @__PURE__ */ new Set(), options = [], found = /* @__PURE__ */ new Set();
			for (let z = 0; z < queue.length; z++) {
				const e = queue[z], t = t0 + e.dirs.length, key = e.p + ":" + Math.min(t, limit) + ":" + t % 2 + ":" + e.fish;
				if (seen.has(key)) continue;
				seen.add(key);
				let c = L.s[e.p];
				if (e.dirs.length && (target(L, q, c) || c === "M")) {
					let label = c + e.fish;
					if (!found.has(label)) {
						found.add(label);
						options.push(e);
					}
					continue;
				}
				for (let d of [
					4,
					0,
					1,
					2,
					3
				]) {
					let raw = near(L, e.p, D[d]);
					if (d !== 4 && check(L, q, raw, t + 1)) continue;
					let i = land(L, e.p, raw);
					queue.push({
						p: i,
						dirs: [...e.dirs, d],
						fish: e.fish || i === L.fish
					});
				}
			}
			return options;
		}
		function solve(L, q, need = true) {
			if (q.won) return !need || q.fish ? [] : null;
			let best = null;
			for (const o of search(L, q)) {
				if (best && best.length <= o.dirs.length) continue;
				let s = q;
				for (let d of o.dirs) s = move(L, s, d).state;
				let tail = solve(L, s, need);
				if (tail !== null && (!best || best.length > tail.length + o.dirs.length)) best = o.dirs.concat(tail);
			}
			return best;
		}
		return {
			defs,
			stage,
			init,
			gate,
			record,
			here,
			ticks,
			near,
			check,
			move,
			solve,
			ids,
			D,
			hazard
		};
	})();

// game/art.mjs
	const Art = (() => {
		const pi = Math.PI, TAU = 2 * pi, { sin, cos, max, min, pow, abs, floor, sqrt } = Math, ink = "#080d29", pale = "#fff1bf", acid = "#e1ff44", col = {
			a: "#55f1ff",
			b: "#ff86cd",
			c: "#ffa952"
		};
		let ctx;
		function pen(c) {
			ctx = c;
			ctx.lineCap = "round";
			ctx.lineJoin = "round";
		}
		function alpha(a, callback) {
			if (a <= .001) return;
			ctx.save();
			ctx.globalAlpha *= min(1, a);
			callback();
			ctx.restore();
		}
		function place(x, y, s, callback, r = 0, sy = s) {
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(r);
			ctx.scale(s, sy);
			callback();
			ctx.restore();
		}
		function box(x, y, w, h, f, r = 0, stroke, sw = 1) {
			ctx.beginPath();
			if (r) ctx.roundRect(x, y, w, h, r);
			else ctx.rect(x, y, w, h);
			fill(f, stroke, sw);
		}
		function fill(f, c, w = 1) {
			if (f) {
				ctx.fillStyle = f;
				ctx.fill();
			}
			if (c) {
				ctx.strokeStyle = c;
				ctx.lineWidth = w;
				ctx.stroke();
			}
		}
		function oval(x, y, rx, ry, f, r = 0, c, sw = 1) {
			ctx.beginPath();
			ctx.ellipse(x, y, rx, ry, r, 0, TAU);
			fill(f, c, sw);
		}
		function path(a, f, c, w = 1) {
			ctx.beginPath();
			ctx.moveTo(a[0], a[1]);
			for (let i = 2; i < a.length; i += 2) ctx.lineTo(a[i], a[i + 1]);
			if (f) ctx.closePath();
			fill(f, c, w);
		}
		function line(x, y, x1, y1, c, sw = 1) {
			path([
				x,
				y,
				x1,
				y1
			], null, c, sw);
		}
		function glow(x, y, r, rgb, p = .5) {
			let a = ctx.createRadialGradient(x, y, 0, x, y, r);
			a.addColorStop(0, "rgba(" + rgb + "," + p + ")");
			a.addColorStop(1, "rgba(" + rgb + ",0)");
			box(x - r, y - r, r * 2, r * 2, a);
		}
		function txt(s, x, y, f, c, al = "center") {
			ctx.font = f;
			ctx.textAlign = al;
			ctx.textBaseline = "middle";
			ctx.fillStyle = c;
			ctx.fillText(s, x, y);
		}
		function grad(x, y, Y, a, b) {
			let g = ctx.createLinearGradient(x, y, x, Y);
			g.addColorStop(0, a);
			g.addColorStop(1, b);
			return g;
		}
		function paw(x, y, z, color) {
			place(x, y, z, () => {
				oval(-4, 3.6, 7.1, 5.8, color, -.56);
				oval(4, 3.6, 7.1, 5.8, color, .56);
				oval(0, .1, 6.9, 7.5, color);
				for (let i = 0; i < 4; i++) oval((i - 1.5) * 7.8, i === 0 || i === 3 ? -6 : -12, 3.45, 4.65, color, (i - 1.5) * .29);
			});
		}
		function fish(x, y, z, t = 0) {
			place(x, y, z, () => {
				glow(0, 0, 42, "255,151,37", .31);
				path([
					-11,
					0,
					-24,
					-10,
					-24,
					10
				], "#ff9a34", ink, 2.5);
				oval(2, 0, 16, 10.6, "#ffbd35", 0, ink, 2.8);
				oval(7, -2, 2.7, 3, ink);
				line(-4, -6, -4, 6, "#fff39d", 2.3);
				line(-1, -5, 4, -6, "#fff39d", 2);
			}, -.21 + sin(t * 2) * .12);
		}
		function moon(x, y, r, t = 0, locked = false) {
			place(x, y, r / 30, () => {
				glow(0, 0, 70, "255,225,104", .46);
				oval(0, 0, 29, 29, "#ffbf38", 0, "#ffda64", 2);
				oval(-1, -2, 27, 26.5, "#fff29c");
				oval(7, -7, 22, 22, "#252d68");
				oval(9, -9, 21.5, 21.5, "#161943");
				oval(-19, 5, 5, 4, "#ffdc65", -.7);
				oval(-8, 17, 3, 3.4, "#ffdc65");
				if (locked) {
					ctx.beginPath();
					ctx.arc(10, -7, 6, pi, 0);
					fill(null, "#ffd366", 3.5);
					box(0, -6, 20, 14, "#ffd366", 3);
					oval(10, -.2, 2.5, 2.5, ink);
				} else dotstar(10, -6, 9 + 1.6 * sin(4 * t), pale, t * .48);
			});
		}
		function dotstar(x, y, r, c, ang) {
			const a = [];
			for (let j = 0; j < 10; j++) {
				let e = j * pi / 5 + ang, rr = j % 2 ? r * .5 : r;
				a.push(x + cos(e) * rr, y + sin(e) * rr);
			}
			path(a, c);
		}
		function cat(x, y, sz, t, dir = 1, id = null, walk = 0, win = false, skin = 0) {
			let echo = !!id, edge = echo ? col[id] : "#8386d8", fur = echo ? {
				a: "#155d87",
				b: "#752c73",
				c: "#a14b23"
			}[id] : "#09091a", scarf = echo ? col[id] : acid;
			if (echo) skin = 0;
			if (skin) [fur, edge, scarf] = [
				null,
				[
					"#fff4e9",
					"#9c8ccd",
					"#ff428e"
				],
				[
					"#f59336",
					"#ffcf7c",
					"#64ffff"
				],
				[
					"#3c2f77",
					"#a19cff",
					"#6fffd7"
				],
				[
					"#29143f",
					"#fa89c6",
					"#ffda4f"
				]
			][skin];
			const eyes = skin === 1 ? "#40faff" : scarf;
			place(x, y, sz / 100, () => {
				let bob = sin(t * 3) * 1.7 + walk * 3 * sin(t * 14), tail = sin(t * 3) * 7;
				ctx.scale(dir, 1);
				ctx.beginPath();
				ctx.moveTo(-13, -18);
				ctx.bezierCurveTo(-44, -9, -65, -37, -46, -53 + tail);
				ctx.bezierCurveTo(-34, -63 + tail, -26, -52 + tail, -36, -46 + tail);
				fill(null, edge, 13);
				ctx.strokeStyle = fur;
				ctx.lineWidth = 9.8;
				ctx.stroke();
				oval(-2, -21, 23, 21, fur, 0, edge, 2.4);
				for (let i = -1; i <= 1; i += 2) oval(13 * i + walk * i * sin(t * 23) * 6, -8 + walk * i * cos(t * 23) * 3, 9, 8, fur, 0, edge, 2);
				let dy = bob * .6;
				path([
					-9,
					-29 + dy,
					-38,
					-36 + tail / 2,
					-54,
					-28 + tail / 2,
					-48,
					-22 + tail / 2,
					-60,
					-17 + tail / 2,
					-28,
					-20,
					-9,
					-21 + dy
				], scarf, ink, 1.6);
				path([
					-23,
					-36 + dy,
					25,
					-33 + dy,
					5,
					-16 + dy,
					-13,
					-21 + dy
				], scarf, ink, 1.9);
				place(2, -53 + bob, 1, () => {
					ctx.beginPath();
					ctx.moveTo(-32, -6);
					ctx.lineTo(-34, -38);
					ctx.quadraticCurveTo(-26, -37, -13, -24);
					ctx.quadraticCurveTo(0, -27, 14, -23);
					ctx.lineTo(33, -39);
					ctx.lineTo(33, -9);
					ctx.lineTo(38, -6);
					ctx.quadraticCurveTo(34, 23, 0, 24);
					ctx.quadraticCurveTo(-28, 24, -38, -6);
					ctx.closePath();
					fill(fur, edge, 2.6);
					path([
						-29,
						-29,
						-18,
						-20,
						-28,
						-14
					], "#bc5868");
					path([
						29,
						-29,
						18,
						-20,
						28,
						-14
					], "#bc5868");
					if (skin === 1) {
						path([
							-35,
							-14,
							-18,
							-12,
							0,
							-16,
							18,
							-12,
							35,
							-14,
							28,
							4,
							1,
							10,
							-28,
							4
						], "#232451");
						for (let i of [-1, 1]) path([
							i * 33,
							-37,
							i * 17,
							-22,
							i * 31,
							-15
						], "#322f64");
					}
					if (skin === 2) {
						for (let i of [-1, 1]) {
							path([
								i * 36,
								0,
								i * 22,
								5,
								i * 33,
								6
							], "#7e342a");
							path([
								i * 8,
								-22,
								i * 9,
								-12,
								i * 15,
								-22
							], "#7e342a");
						}
						path([
							-5,
							-24,
							0,
							-11,
							5,
							-24
						], "#7e342a");
						oval(0, 11, 13, 7, "#fff2c5");
					}
					if (skin === 3) {
						oval(0, -6, 44, 38, "#50eaff14", 0, "#8fffff", 2.7);
						oval(-25, -32, 8, 3, "#e4fffc", -.6);
						for (let i of [-1, 1]) box(i * 38 - 6, -12, 12, 21, scarf, 5, ink, 2);
						dotstar(0, -17, 7, "#faf58e", t);
					}
					if (skin === 4) {
						path([
							-16,
							-19,
							-22,
							-34,
							-10,
							-28,
							0,
							-41,
							10,
							-28,
							22,
							-34,
							16,
							-19
						], "#ffc146", ink, 1.6);
						dotstar(0, -28, 6, "#ff3278", 0);
						for (let i of [-1, 1]) oval(28 * i, 9, 3, 3, "#ff95cb");
					}
					let blink = !win && t % 4.75 < .115;
					for (let i of [-1, 1]) {
						if (!blink && !win) {
							oval(i * 15, -2, 10.4, 8.4, eyes, -i * .26);
							oval(i * 14 + 3, -2, 3, 7.6, ink);
							oval(i * 14 + 5, -6, 1.9, 2, "#ffffff");
						} else {
							ctx.beginPath();
							ctx.moveTo(i * 7, 0);
							ctx.quadraticCurveTo(i * 14, win ? -10 : 3, i * 23, 0);
							fill(null, eyes, 3);
						}
						line(23 * i, 9, 40 * i, 6, edge, 1.6);
						line(24 * i, 12, 39 * i, 14, edge, 1.6);
					}
					path([
						-4,
						7,
						4,
						7,
						0,
						10
					], "#fd8b8a");
					ctx.beginPath();
					ctx.moveTo(-7, 11);
					ctx.quadraticCurveTo(-4, 16, 0, 11);
					ctx.quadraticCurveTo(3, 16, 7, 11);
					fill(null, edge, 1.2);
				}, .05 * sin(t * 2) + walk * .05);
			});
		}
		function layout(L, w, h) {
			let z = min(w / (L.w + .37), h / (L.h * .84 + .57)), dy = z * .84;
			return {
				z,
				dy,
				left: (w - z * L.w) / 2,
				top: (h - dy * L.h) / 2 + z * .06,
				xy(i) {
					return [this.left + (i % L.w + .5) * z, this.top + (floor(i / L.w) + .5) * dy];
				},
				at(x, y) {
					let a = floor((x - this.left) / z), b = floor((y - this.top) / dy);
					return a < 0 || a >= L.w || b < 0 || b >= L.h ? -1 : b * L.w + a;
				}
			};
		}
		function roof(L, i, c, q, t, hot) {
			const alt = (i * 39 + i % L.w * 7 + floor(i / L.w)) % 4;
			let open = "ABC".includes(c) && Heist.gate(q, c), id = c.toLowerCase();
			let tint = open ? col[id] : null;
			let front = i + L.w;
			if (front >= L.s.length || L.s[front] === "#") {
				box(-48, -20, 96, 82, "#0b102c", 8, "#080c23", 3);
				box(-43, 38, 86, 17, "#192048", 4);
				for (let p of [
					-28,
					-15,
					17,
					30
				]) box(p - 3, 44, 7, 12, (p + i * 3) % 5 === 0 ? "#fdb64e" : "#343d68", 1);
			}
			box(-49, -39, 98, 85, "#101737", 9, "#09112e", 2.7);
			box(-48, -40, 96, 78, grad(0, -39, 39, hot ? "#657ac0" : [
				"#455b99",
				"#41528d",
				"#425896",
				"#435991"
			][alt], hot ? "#415e9e" : "#253566"), 8, tint || "#586eb0", 1.65);
			line(-40, -37, 39, -37, "#7991cf", 1.6);
			if (!id.match(/[abc]/)) {
				line(-36, -8, 37, -8, "#14225752", 1.5);
				line(-36, 18, 37, 18, "#14225752", 1.5);
				line(-10, -33, -10, -9, "#14225752", 1.6);
				line(14, -7, 14, 17, "#14225752", 1.6);
				for (let r of [-1, 1]) {
					oval(39 * r, 28, 2.2, 1.8, "#1c2c55");
					oval(-39 * r, -31, 2, 1.8, "#8b9fda99");
				}
			}
			if (hot) box(-46, -38, 92, 74, null, 7, "#d1fda7", 3.4);
			if ("><v^".includes(c)) {
				box(-42, -29, 84, 58, "#0e2944", 10, "#38ffe4", 2);
				place(0, 0, 1, () => {
					for (let j of [-1, 1]) path([
						j * 10 - 8,
						-15,
						j * 10 + 7,
						0,
						j * 10 - 8,
						15
					], null, "#88fff1", 7);
				}, [
					0,
					pi,
					pi / 2,
					-pi / 2
				]["><v^".indexOf(c)]);
			}
			if ("abc".includes(c)) {
				let on = Heist.record(q, c), p = col[c];
				glow(0, 0, 60, c === "a" ? "54,232,255" : c === "b" ? "255,86,165" : "255,175,44", .42);
				oval(0, 5, 35, 27, "#101e47", 0, "#122645", 4);
				oval(0, 0, 34, 26, on ? p : "#20264a", 0, p, 3);
				paw(0, 2, 1.25, on ? "#17214f" : p);
				if (!on) {
					let tt = t * .58 % 1;
					alpha(.74 * (1 - tt), () => oval(0, 1, 35 + tt * 12, 27 + tt * 9, null, 0, p, 2.2));
				}
			}
			if ("ABC".includes(c)) {
				box(-42, -24, 84, 48, "#111b3d", 7, "#101934", 1.8);
				for (let n = -2; n <= 2; n++) line(n * 15 - 4, 19, n * 15 + 4, -19, "#364473", 6);
				if (!open) {
					let s = Heist.record(q, c);
					let wait = s ? s.path.length - 1 - Heist.ticks(q) : 0;
					glow(0, 0, 53, "38,33,63", .94);
					box(-42, -16, 84, 33, "#161d40", 4, col[id], 2.5);
					for (let n of [-1, 1]) box(n * 34 - 3, -16, 7, 32, col[id], 1.6);
					if (wait > 0) txt("+" + wait, 0, 2, "bold 22px Grotesk, sans-serif", col[id]);
					else {
						ctx.beginPath();
						ctx.arc(0, -3, 7.4, pi, 0);
						fill(null, col[id], 3.8);
						box(-11, -4, 22, 16, col[id], 3);
						oval(0, 2, 2, 2, ink);
					}
				} else {
					for (let n of [-1, 1]) box(n * 37 - 3, -20, 8, 40, col[id], 2);
					path([
						-8,
						0,
						-2,
						6,
						10,
						-8
					], null, col[id], 4);
				}
			}
			if (c === "x" || c === "y") {
				let active = Heist.hazard(c, Heist.ticks(q) + 1), k = active ? "#ff677a" : "#7dffc5";
				box(-41, -19, 82, 36, "#182049", 5);
				for (let n of [-1, 1]) box(n * 37 - 4, -21, 9, 42, k, 2, ink, 2);
				if (active) {
					glow(0, 0, 64, "255,12,60", .41);
					for (let u of [
						-9,
						0,
						9
					]) line(-34, u, 34, u, k, 3.5 + sin(t * 5));
				} else for (let n = -1; n <= 1; n++) dotstar(n * 17, 0, 3.8, k, 0);
			}
			if (c === "o") {
				oval(0, 1, 31, 22, "#161433", 0, "#ce9fff", 3);
				glow(0, 0, 52, "189,69,255", .65);
				for (let n = 0; n <= 2; n++) {
					ctx.beginPath();
					ctx.ellipse(0, 0, 25 - 7 * n, 17 - 4.7 * n, 0, t * 3 + n * 1.34, t * 3 + 4.1 + n * 1.34);
					fill(null, "#ecd6ff", 3.7 - n * .8);
				}
			}
			if (c === "M") {
				oval(0, 3, 35, 23, "#131734", 0, "#ffc351", 2.3);
				moon(0, -12 + 4 * sin(t * 2), 26, t, q.rs.length < L.pads.length);
			}
			if (c === "F" && !q.fish) {
				oval(0, 11, 16, 6, "#0a102b7d");
				fish(1, -9 + 4 * sin(t * 3), 1.05, t);
			}
			if (c === "S") {
				oval(0, 1, 27, 19, null, 0, "#8f98ca94", 2);
				oval(0, 1, 4, 3, "#b2bdff");
			}
		}
		function drawBoard(c, w, h, L, q, time, opt = {}) {
			pen(c);
			let a = layout(L, w, h), { z, dy } = a;
			ctx.clearRect(0, 0, w, h);
			const hot = opt.hot || [], hint = opt.hint ?? -1;
			for (let i = 0; i < L.s.length; i++) {
				let ch = L.s[i];
				if (ch === "#") continue;
				let [x, y] = a.xy(i);
				place(x, y, z / 100, () => roof(L, i, ch, q, time, hot.includes(i) || hint === i));
			}
			let anim = opt.anim, T = Heist.ticks(q), k = anim ? min(1, max(0, anim.k)) : 1, u = k * k * (3 - 2 * k);
			for (let r of q.rs) {
				let ps = r.path, j = min(T, ps.length - 1);
				ps[j];
				alpha(.57, () => {
					for (let m = j; m < ps.length - 1; m++) {
						let [x0, y0] = a.xy(ps[m]), [x1, y1] = a.xy(ps[m + 1]);
						if (Math.hypot(x1 - x0, y1 - y0) > z * 1.16) continue;
						for (let k = 1; k < 5; k++) oval(x0 + (x1 - x0) * k / 5, y0 + (y1 - y0) * k / 5, z * .022, z * .022, col[r.id]);
					}
				});
			}
			if (hint >= 0) {
				let [hx, hy] = a.xy(hint);
				place(hx, hy, z / 100, () => {
					let y = -40 + sin(time * 6) * 3;
					path([
						-12,
						y - 5,
						-12,
						y - 18,
						12,
						y - 18,
						12,
						y - 5,
						0,
						y + 7
					], acid, ink, 3);
					line(0, y - 14, 0, y - 7, ink, 2.5);
				});
			}
			if (opt.rival != null && opt.rival >= 0) {
				let [x, y] = a.xy(opt.rival);
				oval(x, y, z * .43, z * .32, null, 0, "#ff5d9c", z * .045);
				place(x + z * .34, y - z * .26, z / 100, () => {
					oval(0, 0, 15, 15, "#ff529d", 0, ink, 2);
					paw(0, 2, .64, "#fff4db");
				});
			}
			let cats = q.rs.map((r) => ({
				id: r.id,
				ps: r.path
			}));
			cats.push({
				id: null,
				ps: q.path
			});
			cats.forEach(({ id, ps }, ci) => {
				let j = min(T, ps.length - 1), p = ps[j], pr = ps[max(0, j - 1)], p0 = anim && T <= ps.length - 1 ? pr : p;
				let [x, y] = a.xy(p), [x0, y0] = a.xy(p0);
				let dir = p % L.w === pr % L.w ? id ? 1 : opt.dir || 1 : p % L.w > pr % L.w ? 1 : -1;
				let warp = Math.hypot(x - x0, y - y0) > 1.3 * z, hop = anim ? sin(k * pi) : 0;
				if (warp) {
					if (u < .5) {
						x = x0;
						y = y0;
					}
				} else {
					x = x0 + (x - x0) * u;
					y = y0 + (y - y0) * u;
				}
				let collide = !!id && p === Heist.here(q);
				if (collide) {
					x += z * (ci === 0 ? -.44 : ci === 1 ? .44 : 0);
					y -= z * (ci === 2 ? .65 : .36);
				}
				let scale = warp ? .98 - hop * .8 : 1;
				if (id) scale *= collide ? .48 : .83;
				oval(x, y + z * .21, z * .27 * scale, z * .105 * scale, "#090b2499");
				alpha(id ? .91 : 1, () => cat(x, y + z * .23 - (p0 !== p ? hop * z * .2 : hop * z * .08), z * .92 * scale, time + ci * .23, dir, id, hop, q.won, opt.skin));
			});
			if (opt.burst) {
				const b = opt.burst, [x, y] = a.xy(b.i), r = b.frac;
				alpha(1 - r, () => {
					for (let i = 0; i < 16; i++) {
						let e = i * TAU / 16, d = z * (.15 + .72 * r) * (i % 2 ? .74 : 1);
						dotstar(x + cos(e) * d, y + sin(e) * d, z * .07 * (1 - r * .8), i % 2 ? pale : b.color, e + r * 2);
					}
				});
			}
			if (opt.rewind) {
				let r = opt.rewind.p;
				let [x, y] = a.xy(opt.rewind.at);
				alpha((1 - r) * .6, () => {
					oval(x, y, 5 * z * r, 4 * z * r, null, 0, opt.rewind.color, z * (.22 - .2 * r));
					glow(x, y, z * (2 + 5 * r), "160,245,255", .48);
				});
			}
			return a;
		}
		function skyline(c, w, h, t) {
			pen(c);
			box(0, 0, w, h, grad(0, 0, h, "#080d2a", "#294798"));
			glow(w * .62, h * .42, w * .52, "60,107,216", .26);
			for (let i = 0; i < 89; i++) {
				let x = i * 357.13 % 3079 / 3079 * w, y = i * 92.13 % 1571 / 1571 * h * .88;
				alpha(.42 + .28 * sin(t * 1.5 + i * 6), () => oval(x, y, i % 4 ? .85 : 1.6, i % 4 ? .85 : 1.6, "#ffe4ae"));
			}
			for (let layer = 0; layer < 3; layer++) {
				let ww = 42 + layer * 21;
				for (let i = -1; i < w / ww + 2; i++) {
					let x = i * ww + layer * 8, y = h * (.7 + layer * .085 + .073 * cos(i * 7.3 + layer * .7) + .04 * sin(11 * i)), co = [
						"#213775",
						"#182956",
						"#0a1335"
					][layer];
					box(x, y, ww + 1, h - y, co);
					if ((i + layer) % 3) path([
						x,
						y,
						x + ww * .52,
						y - ww * .42,
						x + ww,
						y
					], co);
					if (!(i % 4)) {
						box(x + ww * .21, y - ww * .49, ww * .14, ww * .5, co);
						line(x + ww * .28, y - ww * .48, x + ww * .28, y - ww * .95, co, 2.1);
					}
					for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) if (Math.sin(i * 231.2 + j * 34.5 + k * 6.6 + layer) >= .07) {
						let v = (i + j + k) % 4;
						box(x + ww * (.1 + k * .233), y + (j + .4) * ww * .33, ww * .1, ww * .14, v === 0 ? "#f9ad5498" : "#30488791", 1.2);
					}
				}
			}
		}
		return {
			drawBoard,
			layout,
			skyline,
			pen,
			cat,
			paw,
			fish,
			moon,
			col,
			ink,
			acid
		};
	})();

// game/deck.json
	var deck_default = [
		[[
			"##M##",
			"##A##",
			"a#S..",
			"x#.#.",
			"..F.."
		], 15],
		[[
			"#...a#",
			"#x##.#",
			"#S#...",
			"#F#x#.",
			"#.A.M#"
		], 14],
		[[
			"###M###",
			"###B###",
			"#.....#",
			"#F#.#.#",
			"a..S.A.",
			"##.###b"
		], 16],
		[[
			"a..S...",
			".#.###.",
			"y#F#.#b",
			".....A.",
			"##B##x.",
			"##M##.."
		], 14],
		[[
			"..S.AFo",
			"b.#.#.#",
			"..#o#..",
			"###x##B",
			"a...##M"
		], 23],
		[[
			"..a#.#M",
			".##.F#B",
			"x#o#...",
			".#.#y#.",
			".S.A.#o",
			"##.##.b"
		], 25],
		[[
			"by..##c",
			".##.##.",
			".#.o.x.",
			"FAS#B##",
			"o#.x.CM",
			".#.#.##",
			"...#a##"
		], 30],
		[[
			"ayF.##o",
			".##S...",
			"...#.#x",
			"#.#..A.",
			"x..#B#b",
			".#C#y##",
			"o#M#..c"
		], 31],
		[[
			"..a#...",
			".#.#.#.",
			"...S.Fb",
			".#.#.#.",
			"...A.#x",
			"###B##.",
			"###M###"
		], 12],
		[[
			"##M##",
			"##B##",
			"..A..",
			".###F",
			".x...",
			".#.#.",
			"byS.a"
		], 14],
		[[
			"..x..o",
			"b.#.#.",
			"AB#S..",
			"M...#.",
			"##o##.",
			"##.F.a"
		], 23],
		[[
			"a.F###",
			"##.x.#",
			"...#.#",
			"SA..BM",
			"...#.#",
			"##...#",
			"b..###"
		], 22],
		[[
			"o..#M##",
			".#.#B##",
			"a#..A..",
			"##.##x.",
			"...SF.b",
			"o#.##.."
		], 17],
		[[
			"b..#.",
			".#.B.",
			".x.#.",
			"##S#M",
			"a..#F",
			".#.A.",
			"...#."
		], 14],
		[[
			"#.b...",
			".##.#.",
			"....#.",
			"MA#B.S",
			"..x.#.",
			".##.#F",
			"#.a..."
		], 23],
		[[
			"a...#M#",
			".##.#B#",
			".x..FA.",
			".#.#.#.",
			"o..S..b",
			"#...#.o"
		], 19],
		[[
			"b...",
			".#S.",
			"...#",
			"#AxF",
			"MB#.",
			"a..."
		], 20],
		[[
			"###M##o",
			"o.A.B.b",
			"#.#.#.#",
			"...S...",
			"..#.#..",
			"F#..a#."
		], 21],
		[[
			"...##",
			".#.##",
			"..SAM",
			".####",
			".Fa##"
		], 13],
		[[
			"#a..F#",
			"#.##x#",
			"...#S#",
			".#x#.#",
			"#M.A.#"
		], 14],
		[[
			"a.y.##",
			".##.##",
			"..F.BM",
			"S##.##",
			".#..##",
			".##Ax.",
			"..b..."
		], 14],
		[[
			"MBx#o",
			"##...",
			"####A",
			".xo..",
			".###S",
			".#F..",
			"a#.b."
		], 25],
		[[
			"..x..#",
			".###S#",
			"a#o.x.",
			"#.##A#",
			"F..y.#",
			"##.##.",
			"MB..ob"
		], 29],
		[[
			"b...o..",
			"y##A##.",
			".#.S.F.",
			"..o#x##",
			"##.B..a",
			"##x#C##",
			"c..#M##"
		], 30],
		[[
			"o.x#.xa",
			"##...#y",
			"MC.#.#.",
			"###.#S.",
			".yBF..#",
			".##A#.#",
			"c#b.x.o"
		], 31],
		[[
			"..a#...",
			".#.#.#.",
			"...S..b",
			".#.#.#.",
			"...A.#.",
			"###B##F",
			"###M###"
		], 22],
		[[
			"a.S.b",
			".#F#.",
			"...x.",
			".###.",
			"y.A..",
			"##B##",
			"##M##"
		], 15],
		[[
			"o....a",
			"F#.##.",
			"..S.#.",
			"x##.o.",
			"..B.##",
			".bAM##"
		], 19],
		[[
			"b#.S.#a",
			".#.A.#.",
			".......",
			"#.#F#x#",
			"#..By.#",
			"###M###"
		], 22],
		[[
			"##M#..o",
			"##B#.#.",
			"..A..#a",
			".x##.##",
			"b.FS...",
			"..##.#o"
		], 17],
		[[
			"...#.",
			".#.A.",
			"a..#.",
			"##S#M",
			".x.#.",
			".#FB.",
			"b..#."
		], 14],
		[[
			"#..Mx.#",
			".#FA.#.",
			"a#x#.#b",
			"...B...",
			".##.##.",
			"...S..."
		], 23],
		[[
			"#..F#.o",
			"o..S..b",
			".#.#.#.",
			".x...A.",
			".##.#B#",
			"a...#M#"
		], 19],
		[[
			".F.#..",
			".#..S.",
			".BA.#.",
			"aM#..b"
		], 20],
		[[
			"o##M###",
			"b.B.A.o",
			"#.#.#F#",
			"...Sy..",
			"..#.#..",
			".#a..#."
		], 15],
		[[
			"##...",
			"##F#.",
			"MAS..",
			"####.",
			"##a.."
		], 13],
		[[
			"#a...#",
			"#.##x#",
			"...#S#",
			".#x#.#",
			"#MFA.#"
		], 14],
		[[
			"###M###",
			"###B###",
			"#.....#",
			"#.#.#.#",
			"a..SFA.",
			"##.###b"
		], 14],
		[[
			"...S..a",
			".###.#.",
			"b#F#.#y",
			".A.....",
			".x##B##",
			"..##M##"
		], 20],
		[[
			".b.#a",
			".F.#.",
			"S###.",
			"..ox.",
			"A####",
			"...##",
			"o#.BM"
		], 23],
		[[
			"M#x#a..",
			"B#..##.",
			"...#o#x",
			".#y#.#.",
			"o#.AFS.",
			"b.##.##"
		], 20],
		[[
			"b...oF.",
			"y##A##.",
			".#.S...",
			"y.o#x##",
			"##.B..a",
			"##x#C##",
			"c..#M##"
		], 30],
		[[
			"c..#M#o",
			"##y#C#.",
			"b#B#..x",
			".A.F#.#",
			"x#.#...",
			"..yS##.",
			"o##..ya"
		], 31],
		[[
			"###M###",
			".##B###",
			".#.A...",
			".#.#.#.",
			"b..S...",
			".#.#.#.",
			"F..#a.."
		], 18],
		[[
			"##M##",
			"##B##",
			"..A..",
			".###.",
			".x.F.",
			".#.#.",
			"b.S.a"
		], 14],
		[[
			"o..x..",
			".#.#.b",
			"..S#BA",
			".#..FM",
			".##o##",
			"a...##"
		], 19],
		[[
			"###..b",
			"#..F##",
			"#.#...",
			"MB..AS",
			"#y#...",
			"#.x.##",
			"###..a"
		], 22],
		[[
			"o.a#Fo",
			".###.#",
			".y....",
			"##.#S#",
			"MBA#.#",
			"##.x..",
			"##..b."
		], 17],
		[[
			".#...",
			".A.#.",
			".#.Fa",
			"M#S##",
			".#.x.",
			".B.#.",
			"y#..b"
		], 14],
		[[
			"...S...",
			".##.##.",
			"...B...",
			"a#x#.#b",
			".#.A.#F",
			"#..M..#"
		], 27],
		[[
			"#oF..a",
			"..#x#.",
			"....#.",
			".S#...",
			"#...##",
			"..#ABM",
			"ob..##"
		], 21],
		[[
			".F.b",
			".S#.",
			"#...",
			"..A#",
			".#BM",
			"...a"
		], 20],
		[[
			"#o#...",
			"#....#",
			"#A#.#.",
			"M..S..",
			"#B#.#a",
			"#....#",
			"ob#.F."
		], 19],
		[[
			"..a##",
			".####",
			"F.SAM",
			".#.##",
			"...##"
		], 13],
		[[
			"#####",
			".xS..",
			".###A",
			".#.xy",
			"a..#M",
			"##.F#"
		], 22],
		[[
			"####.b",
			"##..A#",
			"##F#.#",
			"MB..S#",
			"##.#..",
			"##...#",
			"####a#"
		], 14],
		[[
			"...b..",
			".xA##.",
			"##..#.",
			"##.##S",
			"MB....",
			"##.##.",
			"##.yFa"
		], 18],
		[[
			".FS.A.o",
			"b.#.#.#",
			".y#o#..",
			"###x##B",
			"a...##M"
		], 23],
		[[
			"##.##.b",
			".S.A.#o",
			"F#.#y#.",
			"x#o#...",
			".##..#B",
			"..a#.#M"
		], 20],
		[[
			"##a#.F.",
			"##.#.#.",
			"MC.x.#o",
			"##B#SA.",
			".x.o.#.",
			".##.##.",
			"c##..yb"
		], 31],
		[[
			"c..#M#o",
			"##y#C#.",
			"b#B#..x",
			".AF.#.#",
			"x#.#...",
			"...S##.",
			"o##..ya"
		], 31],
		[[
			"..b...#",
			".#.####",
			".....##",
			"##S#ABM",
			"a....##",
			".#.#.##",
			"F....##"
		], 19],
		[[
			"##MAb.",
			"##FB..",
			".o.##x",
			".#.S..",
			".##.#y",
			"a....o"
		], 19],
		[[
			"###M###",
			"#..B..#",
			"#x#.#.#",
			"x......",
			".#.AF#.",
			"a#.S.#b"
		], 23],
		[[
			".b..##",
			"..x.##",
			"#.#ABM",
			"#S#.##",
			".F....",
			"#.###.",
			"o.#a.o"
		], 17],
		[[
			"...#.",
			".#.A.",
			"a..#.",
			"##S#M",
			".xF#.",
			".#.B.",
			"b..#."
		], 14],
		[[
			"...S...",
			".##.##.",
			"...B...",
			"a#x#F#b",
			".#.A.#.",
			"#x.M..#"
		], 23],
		[[
			"b..#Ma",
			".#.AB.",
			".S..#.",
			"..#..F"
		], 20],
		[[
			"ob#...",
			"#...F#",
			"#B#.#a",
			"M..S..",
			"#A#.#.",
			"#....#",
			"#o#..."
		], 17],
		[[
			"##...",
			"##.#.",
			"MAS..",
			"####F",
			"##a.."
		], 13],
		[[
			"#..##",
			"M#..a",
			".x.#.",
			"A###.",
			"FxSx.",
			"#####"
		], 14],
		[[
			"####.b",
			"##.FA#",
			"##.#.#",
			"MB..S#",
			"##.#..",
			"##...#",
			"####a#"
		], 17],
		[[
			"##M##..",
			"##B##x.",
			".....Ax",
			"y#.#.#b",
			".#F###.",
			"a..S..."
		], 14],
		[[
			".bF#a",
			"...#.",
			"S###.",
			"..ox.",
			"A####",
			"y..##",
			"o#.BM"
		], 29],
		[[
			"##.##.b",
			".S.A.#o",
			".#x#y#.",
			"x#o#...",
			"F##..#B",
			"..a#.#M"
		], 20],
		[[
			"##a#...",
			"##.#.#.",
			"MC.x.#o",
			"##B#SA.",
			"Fx.o.#.",
			".##.##.",
			"c##..yb"
		], 30],
		[[
			"c..#M#o",
			"##y#C#.",
			"b#B#..x",
			"FA..#.#",
			"x#.#...",
			"...S##.",
			"o##..ya"
		], 31],
		[[
			"..y#a..",
			".#.#.#.",
			"b..S...",
			".#.#.#.",
			".#.A.F.",
			".##B###",
			"###M###"
		], 14],
		[[
			"##....a",
			"##.#.#.",
			"MBA#..S",
			"##F#x#.",
			"##y...b"
		], 15],
		[[
			"..x..o",
			"b.#.#.",
			"AB#S..",
			"M...#.",
			"##o##.",
			"##..Fa"
		], 23],
		[[
			"###..b",
			"#..F##",
			"#.#...",
			"MB..AS",
			"#.#...",
			"#.x.##",
			"###..a"
		], 22],
		[[
			"o#.##..",
			"...S..b",
			"##.##x.",
			"a#..A..",
			".#.#B##",
			"o.F#M##"
		], 20],
		[[
			"..a#..b",
			".#y#x#.",
			"...S...",
			"#A###B#",
			"..FM..."
		], 16],
		[[
			"...S...",
			".##F##.",
			"...B...",
			"a#x#.#b",
			".#.A.#.",
			"#x.M..#"
		], 23],
		[[
			"#M#F..a",
			"#B#.##.",
			".A...x.",
			".#.#.#.",
			"b..S..o",
			"o.#...#"
		], 22],
		[[
			"a...",
			"MB#.",
			"#A..",
			".F.#",
			".#S.",
			"b..."
		], 21],
		[[
			"...#o#",
			"#....#",
			".#.#A#",
			"..SF.M",
			"a#.#B#",
			"#....#",
			".x.#bo"
		], 13],
		[[
			"...##",
			"F#.##",
			"..SAM",
			".####",
			"..a##"
		], 14],
		[[
			"#M.A.#",
			".#x#.#",
			"...#S#",
			"#.##x#",
			"#aF..#"
		], 14],
		[[
			"###M###",
			"###B###",
			"#F....#",
			"#.#.#.#",
			".A.S..a",
			"b###.##"
		], 16],
		[[
			"a.y.##",
			".##.##",
			"....BM",
			"S##y##",
			".#..##",
			".##Ax.",
			"..bF.."
		], 20],
		[[
			"a#.bF",
			".#...",
			".###S",
			".xo..",
			"####A",
			"##...",
			"MB.#o"
		], 23],
		[[
			"##.##.b",
			"FS.A.#o",
			".#.#y#.",
			"x#o#...",
			".##..#B",
			"..a#.#M"
		], 20],
		[[
			"c##.Fyb",
			".##.##.",
			".x.o.#.",
			"##B#SA.",
			"MC.x.#o",
			"##.#.#.",
			"##a#..."
		], 34],
		[[
			"o.x.b#c",
			"#.#A##.",
			"#...By.",
			".S#.###",
			".#.#.CM",
			"y#.F.##",
			"a..#x.o"
		], 32],
		[[
			".F...##",
			".#.#.##",
			"a....##",
			"##S#ABM",
			".....##",
			".#.####",
			"..b...#"
		], 18],
		[[
			"##M##",
			"##B##",
			"..AF.",
			".###.",
			".x...",
			".#.#.",
			"b.S.a"
		], 14],
		[[
			"o....a",
			".#.##.",
			"..S.#.",
			"x##Fo.",
			"..B.##",
			".bAM##"
		], 19],
		[[
			"###..b",
			"#...##",
			"#.#...",
			"MB..AS",
			"#F#...",
			"#.x.##",
			"###..a"
		], 24],
		[[
			"..##.#o",
			"bF.S...",
			".x##.##",
			"..A..#a",
			"##B#.#.",
			"##M#..o"
		], 17],
		[[
			".#..b",
			".B.#.",
			".#.x.",
			"M#S##",
			".#..a",
			".A.#.",
			"F#..."
		], 16],
		[[
			"#.a..F",
			".##.#.",
			"..x.#.",
			"MA#B.S",
			"....#.",
			".##.#.",
			"#.b..."
		], 23],
		[[
			"a...#M#",
			".##.#B#",
			".x...A.",
			".#.#.#.",
			"o..SF.b",
			"#...#.o"
		], 19],
		[[
			"...#..",
			".#..S.",
			"FBA.#.",
			"aM#..b"
		], 20],
		[[
			"#o#...",
			"#...F#",
			"#A#.#.",
			"M..S..",
			"#B#x#a",
			"#....#",
			"ob#..."
		], 18],
		[[
			"...##",
			".#.##",
			"F.SAM",
			".####",
			"..a##"
		], 13],
		[[
			"##..#",
			"a..#M",
			".#.x.",
			"F###A",
			".xS..",
			"#####"
		], 14],
		[[
			"##.###b",
			"a..S.A.",
			"#.#.#F#",
			"#.....#",
			"###B###",
			"###M###"
		], 17],
		[[
			"..##M##",
			".x##B##",
			".A...F.",
			"b#.#.#y",
			".###.#.",
			"...S..a"
		], 16],
		[[
			"a...##M",
			"###x##B",
			"F.#o#..",
			"b.#.#x#",
			"..S.A.o"
		], 25],
		[[
			"#..x..",
			"#S###.",
			"...o#a",
			"#A##.#",
			"#Fy...",
			".##.##",
			"bo..BM"
		], 28],
		[[
			"b...o..",
			"y##A##.",
			".#.S...",
			"..o#x##",
			"##.B..a",
			"##x#C##",
			"c.F#M##"
		], 30],
		[[
			"ay..##o",
			".##S...",
			"...#.#x",
			"#.#..A.",
			"xF.#B#b",
			".#C#y##",
			"o#M#..c"
		], 31],
		[[
			".y.#a..",
			".#.#.#.",
			"b..SF..",
			".#.#.#.",
			".#.A...",
			".##B###",
			"###M###"
		], 12],
		[[
			"a.S.b",
			".#F#.",
			"x..x.",
			".###.",
			"..A..",
			"##B##",
			"##M##"
		], 14],
		[[
			"o..x..",
			".#.#.b",
			"..S#BA",
			".#...M",
			".##o##",
			"aF..##"
		], 23],
		[[
			"###..b",
			"#...##",
			"#.#...",
			"MB..AS",
			"#.#F..",
			"#.x.##",
			"###..a"
		], 22],
		[[
			".b..##",
			"..x.##",
			"#.#ABM",
			"#S#F##",
			"......",
			"#.###.",
			"o.#a.o"
		], 17],
		[[
			"..F#.",
			".#.A.",
			"a..#.",
			"##S#M",
			".x.#.",
			".#.B.",
			"b..#."
		], 16],
		[[
			"...a.#",
			".#.##.",
			".#.x..",
			"S.B#AM",
			".#....",
			"F#.##.",
			"...b.#"
		], 23],
		[[
			"#M#...a",
			"#B#.##.",
			"yA...x.",
			".#.#.#.",
			"b..S..o",
			"o.#.F.#"
		], 20],
		[[
			"b..#Ma",
			".#.AB.",
			".S..#.",
			"F.#.y."
		], 23],
		[[
			"###M##o",
			"o.A.B.b",
			"#F#.#.#",
			"...S...",
			"..#.#..",
			".#..a#."
		], 15],
		[[
			"...F.",
			".#.#.",
			"a#S..",
			"##A##",
			"##M##"
		], 14],
		[[
			"#.A.M#",
			"#.#x#.",
			"#S#...",
			"#x##.#",
			"#.F.a#"
		], 14],
		[[
			"###M###",
			"###B###",
			"#.....#",
			"#.#.#.#",
			"aF.S.A.",
			"##.###b"
		], 14],
		[[
			"...b..",
			".xA##.",
			"##..#.",
			"##.##S",
			"MB...F",
			"##.##.",
			"##.y.a"
		], 14],
		[[
			"MB.#o",
			"##...",
			"####A",
			".xoF.",
			".###S",
			".#...",
			"a#.b."
		], 23],
		[[
			"b.##.##",
			"o#.A.S.",
			".#y#.#.",
			"...#o#x",
			"B#F.##.",
			"M#.#a.."
		], 25],
		[[
			"...#a##",
			".#.#.##",
			"o#.xFCM",
			".AS#B##",
			".#.o.x.",
			".##.##.",
			"by..##c"
		], 30],
		[[
			"o#M#..c",
			".#C#y##",
			"x.F#B#b",
			"#.#..A.",
			"...#.#x",
			".##S...",
			"ay..##o"
		], 31],
		[[
			"###M###",
			".##B###",
			".#.A...",
			".#.#.#F",
			"b..S...",
			".#.#.#.",
			"...#a.."
		], 16],
		[[
			"a....##",
			".#.#.##",
			"S..#ABM",
			".#x#x##",
			"b...F##"
		], 15],
		[[
			"###M###",
			"#.FB..#",
			"#.#.#x#",
			".......",
			".#.A.#.",
			"b#.S.#a"
		], 23],
		[[
			"o#.##..",
			"...S..b",
			"##.##x.",
			"a#y.A.F",
			".#.#B##",
			"o..#M##"
		], 18],
		[[
			"F#...",
			".A.#.",
			".#..a",
			"M#S##",
			".#.xx",
			".B.#.",
			".#..b"
		], 16],
		[[
			"#.a...",
			".##.#.",
			"..x.#.",
			"MA#B.S",
			"...F#.",
			".##.#.",
			"#.b..."
		], 23],
		[[
			"##..bo",
			"MBA#F.",
			"##...#",
			"...#S.",
			".#....",
			".#x#..",
			"a...o#"
		], 19],
		[[
			"b...",
			".#S.",
			"...#",
			"#A..",
			"MB#.",
			"a..F"
		], 20],
		[[
			"...#bo",
			"#....#",
			"a#F#B#",
			"..S..M",
			".#.#A#",
			"#....#",
			"...#o#"
		], 13],
		[[
			"##a..",
			"####.",
			"MASF.",
			"##.#x",
			"##..."
		], 13],
		[[
			"##..#",
			"a..#M",
			".#.xF",
			".###A",
			".xSy.",
			"#####"
		], 14],
		[[
			"...b.x",
			".xA##.",
			"##..#.",
			"##.##S",
			"MB.F..",
			"##.##.",
			"##.y.a"
		], 16],
		[[
			"..S.A.o",
			"b.#.#.#",
			"F.#o#..",
			"###x##B",
			"a...##M"
		], 25],
		[[
			"bo..BM",
			".##.##",
			"#.y...",
			"#A##.#",
			"...o#a",
			"#S###.",
			"#F.x.."
		], 20],
		[[
			"..o...b",
			"F##A##y",
			"...S.#.",
			"##x#o..",
			"a..B.##",
			"##C#x##",
			"##M#..c"
		], 31],
		[[
			"###M###",
			"###B##.",
			".x.A.#.",
			".#.#.#F",
			"...S..b",
			".#.#.#.",
			"..a#..."
		], 18],
		[[
			"b....##",
			".#x#.##",
			"S..#ABM",
			"F#.#.##",
			"a....##"
		], 14],
		[[
			"##MAb.",
			"##.B..",
			"Fo.##x",
			".#.S..",
			".##.#.",
			"a....o"
		], 23],
		[[
			"###..a",
			"#.x.##",
			"#.#..F",
			"MB..AS",
			"#.#...",
			"#...##",
			"###..b"
		], 22],
		[[
			"##..b.",
			"##.x..",
			"MBA#.#",
			"##F#S#",
			"......",
			".###.#",
			"o.a#.o"
		], 17],
		[[
			"b..#a..",
			".#x#.#.",
			"...SF..",
			"#B###A#",
			"...M..."
		], 14],
		[[
			"...a.#",
			".#F##.",
			".#.x..",
			"S.B#AM",
			".#....",
			".#.##.",
			"...b.#"
		], 23],
		[[
			"ax..#M#",
			".##.#B#",
			".x...A.",
			"F#.#.#.",
			"o..S..b",
			"#...#.o"
		], 21],
		[[
			"...b",
			".S#.",
			"#...",
			"..A#",
			".#BM",
			"F..a"
		], 20],
		[[
			".#..a#.",
			"..#.#..",
			"...S...",
			"#.#.#F#",
			"o.A.B.b",
			"###M##o"
		], 13],
		[[
			"..x..",
			".#.#.",
			".FS#a",
			"##A##",
			"##M##"
		], 13],
		[[
			"#MyA.#",
			".#x#.#",
			"F..#S#",
			"#.##x#",
			"#a...#"
		], 20],
		[[
			"b.####",
			"#A..##",
			"#.#.##",
			"#SF.BM",
			"..#.##",
			"#...##",
			"#a####"
		], 14],
		[[
			"a..S...",
			".#.###.",
			"y#.#F#b",
			".....A.",
			"##B##x.",
			"##M##.."
		], 20],
		[[
			"MB.#o",
			"##...",
			"####A",
			".xo..",
			".###S",
			".#y..",
			"a#.bF"
		], 23],
		[[
			"M#.#a..",
			"B#F.##.",
			"...#o#x",
			".#y#.#.",
			"o#.AyS.",
			"b.##.##"
		], 25],
		[[
			"o#M#F.c",
			".#C#y##",
			"x..#B#b",
			"#.#..A.",
			"...#.#x",
			".##S...",
			"ayy.##o"
		], 33],
		[[
			"###M###",
			"###B##.",
			"...A.#F",
			".#.#.#.",
			"...S..b",
			".#.#.#.",
			"..a#..."
		], 20],
		[[
			"##...Fa",
			"##.#.#.",
			"MBA#..S",
			"##.#x#.",
			"##....b"
		], 14],
		[[
			"..x..o",
			"b.#.#.",
			"AB#S..",
			"M...#.",
			"##o##F",
			"##...a"
		], 19],
		[[
			"###..b",
			"#.F.##",
			"#.#...",
			"MB..AS",
			"#.#...",
			"#.x.##",
			"###..a"
		], 23],
		[[
			"o.#a.o",
			"#.###.",
			"...y..",
			"#S#.##",
			"#.#ABM",
			"..x.##",
			".b.F##"
		], 18],
		[[
			"...M...",
			"#A###B#",
			"...S...",
			"F#.#x#.",
			"..a#..b"
		], 18],
		[[
			"#.b...",
			".##.#.",
			"..F.#.",
			"MA#B.S",
			"..x.#.",
			".##.#.",
			"#.a..."
		], 23],
		[[
			"ob..##",
			"..#ABM",
			"#...##",
			".S#...",
			"....#.",
			"..#x#F",
			"#o...a"
		], 23],
		[[
			".F.a",
			".#BM",
			"..A#",
			"#..x",
			".S#.",
			"...b"
		], 20],
		[[
			"#o#...",
			"#....#",
			"#A#.#.",
			"M.FS..",
			"#B#.#a",
			"#....#",
			"ob#..."
		], 13],
		[[
			"##M##",
			"##A##",
			"a#S..",
			".#F#.",
			"...x."
		], 13],
		[[
			"#...a#",
			"#x##.#",
			"#S#..x",
			"#.#x#.",
			"#FA.M#"
		], 14],
		[[
			"b.####",
			"#A..##",
			"#x#.##",
			"#S..BM",
			"..#.##",
			"#.F.##",
			"#a####"
		], 16],
		[[
			"a.y.##",
			".##.##",
			"...FBM",
			"S##.##",
			".#..##",
			".##Ax.",
			"..b..."
		], 14],
		[[
			"..S.A.o",
			"b.#.#.#",
			"..#o#..",
			"###x##B",
			"a..F##M"
		], 23],
		[[
			"##.##.b",
			".S.A.#o",
			".#.#y#.",
			"x#o#y..",
			"F##..#B",
			"..a#.#M"
		], 20],
		[[
			"c..#M##",
			"##x#C##",
			"##.BF.a",
			"..o#x##",
			".#.S...",
			"y##A##.",
			"b...o.."
		], 30],
		[[
			"o.x.b#c",
			"#.#A##.",
			"#...ByF",
			".S#.###",
			".#.#.CM",
			"y#...##",
			"a..#x.o"
		], 31],
		[[
			"###M###",
			"###B##.",
			"...A.#.",
			".#F#.#.",
			"...S..b",
			".#.#.#.",
			"..a#.x."
		], 12],
		[[
			"b.S.a",
			".#.#y",
			".x..F",
			".###.",
			"..A..",
			"##B##",
			"##M##"
		], 14],
		[[
			"##...a",
			"##o##.",
			"M...#.",
			"AB#S..",
			"b.#.#.",
			"..x.Fo"
		], 19],
		[[
			"oya#.o",
			".###.#",
			".F....",
			"##.#S#",
			"MBA#.#",
			"##.x..",
			"##..b."
		], 18],
		[[
			"..a#.Fb",
			"x#.#x#.",
			"...S...",
			"#A###B#",
			"...M..."
		], 14],
		[[
			"#..M.F#",
			".#.A.#.",
			"a#x#.#b",
			"..yB...",
			".##.##.",
			"...S..."
		], 25],
		[[
			"##.ybo",
			"MBA#..",
			"##...#",
			"...#S.",
			".#....",
			".#x#.F",
			"a...o#"
		], 21],
		[[
			".x.b",
			".S#.",
			"#..F",
			"..A#",
			".#BM",
			"...a"
		], 22],
		[[
			"o##M###",
			"b.B.Ayo",
			"#.#.#.#",
			"...S...",
			"..#.#..",
			".#a..#F"
		], 21],
		[[
			"##M##",
			"##A##",
			"..S#a",
			".#.#.",
			"..F.."
		], 13],
		[[
			"#...a#",
			"#x##.#",
			"#S#...",
			"#.#x#y",
			"#FA.M#"
		], 14],
		[[
			"#a####",
			"#...##",
			"..#.##",
			"#S..BM",
			"#.#.##",
			"#A..##",
			"bF####"
		], 14],
		[[
			"...S..a",
			".###.#.",
			"b#.#.#y",
			".A.....",
			".x##B##",
			".F##M##"
		], 24],
		[[
			"a#.b.",
			".#.x.",
			".###S",
			".xo.F",
			"####A",
			"##...",
			"MB.#o"
		], 23],
		[[
			"b.##.##",
			"o#.A.S.",
			"F#y#.#.",
			"...#o#x",
			"B#..##.",
			"M#.#a.."
		], 20],
		[[
			"b...o..",
			"y##A##.",
			".#.S...",
			"..o#x##",
			"##FB..a",
			"##x#C##",
			"c..#M##"
		], 30],
		[[
			"o##..ya",
			"..FS##.",
			"x#.#...",
			".A..#.#",
			"b#B#..x",
			"##y#C#.",
			"c..#M#o"
		], 31],
		[[
			"..a#.F.",
			".#.#.#.",
			"...S..b",
			".#.#.#.",
			"...A.#.",
			"###B##.",
			"###M###"
		], 18],
		[[
			"a.S.b",
			".#.#.",
			"...x.",
			".###.",
			"F.A..",
			"##B##",
			"##M##"
		], 14],
		[[
			"##...a",
			"##o##.",
			"M...#.",
			"AB#S..",
			"bF#.#.",
			"..x..o"
		], 19],
		[[
			"aF.###",
			"##.x.#",
			"...#.#",
			"SA..BM",
			"...#.#",
			"##...#",
			"b..###"
		], 22],
		[[
			"##M#..o",
			"##B#x#.",
			"..A..#a",
			".x##.##",
			"b..S...",
			"..##F#o"
		], 18],
		[[
			".#.F.",
			".A.#.",
			".#..a",
			"M#S##",
			".#.x.",
			".B.#.",
			".#..b"
		], 18],
		[[
			"..xS...",
			".##F##.",
			"...B...",
			"a#x#.#b",
			".#.A.#.",
			"#..M..#"
		], 24],
		[[
			"##..bo",
			"MBA#..",
			"##F..#",
			"...#S.",
			".#x...",
			".#x#..",
			"a...o#"
		], 21],
		[[
			"o##M###",
			"b.B.A.o",
			"#.#.#.#",
			"...S...",
			".F#.#..",
			".#a..#."
		], 17],
		[[
			"..a##",
			".####",
			"..SAM",
			"F#.##",
			"...##"
		], 14],
		[[
			"#.A.M#",
			"#.#x#.",
			"#S#F..",
			"#x##.#",
			"#...a#"
		], 18],
		[[
			"###M###",
			"###B###",
			"#.....#",
			"#.#.#.#",
			"a.FS.A.",
			"##.###b"
		], 14],
		[[
			"..b...",
			".##Ax.",
			".#..##",
			"S##.##",
			"....BM",
			".##F##",
			"a.y.##"
		], 16],
		[[
			"a.F.##M",
			"###x##B",
			"..#o#..",
			"b.#.#.#",
			"..S.A.o"
		], 23],
		[[
			"##.##.b",
			"yS.A.#o",
			".#F#y#.",
			"x#o#...",
			".##..#B",
			"..a#.#M"
		], 20],
		[[
			"...#a##",
			".#.#.##",
			"o#.x.CM",
			".AS#B##",
			".#.o.x.",
			"F##.##.",
			"by..##c"
		], 30],
		[[
			"a..#x.o",
			"y#...##",
			".#.#.CM",
			".S#.###",
			"#F..By.",
			"#.#A##.",
			"o.x.b#c"
		], 31],
		[[
			"###M###",
			"###B##.",
			"...A.#.",
			".#.#.#F",
			"...S..b",
			".#.#.#.",
			"..a#..."
		], 18],
		[[
			"##....a",
			"##.#F#.",
			"MBA#..S",
			"##.#x#.",
			"##....b"
		], 14],
		[[
			"o....a",
			".#.##.",
			"..S.#.",
			"x##.o.",
			".FB.##",
			".bAM##"
		], 19],
		[[
			"a#.S.#b",
			".#.A.#.",
			"..x..F.",
			"#x#.#.#",
			"#..B..#",
			"###M###"
		], 23],
		[[
			".b..##",
			"..x.##",
			"#.#ABM",
			"#S#.##",
			"......",
			"#.###.",
			"o.#aFo"
		], 17],
		[[
			"b..#.",
			".#FB.",
			".x.#.",
			"##S#M",
			"a..#.",
			".#.A.",
			"...#."
		], 14],
		[[
			"...b.#",
			".#F##.",
			".#....",
			"S.B#AM",
			".#.x..",
			".#.##.",
			"...a.#"
		], 23],
		[[
			"#M#...a",
			"#B#.##.",
			".A...x.",
			".#.#.#.",
			"bF.S..o",
			"o.#...#"
		], 19],
		[[
			"...#F.",
			".#..S.",
			".BA.#.",
			"aM#..b"
		], 21],
		[[
			".#..a#.",
			"..#.#..",
			"...S..F",
			"#.#.#.#",
			"o.A.B.b",
			"###M##o"
		], 17],
		[[
			"##...",
			"##.#.",
			"MASF.",
			"####.",
			"##a.."
		], 13],
		[[
			"#####",
			".xS..",
			"F###A",
			".#.x.",
			"a..#M",
			"##..#"
		], 14],
		[[
			"b###.##",
			".A.SF.a",
			"#.#.#.#",
			"#.....#",
			"###B###",
			"###M###"
		], 14],
		[[
			"...S..a",
			".###.#.",
			"b#.#.#y",
			".AF...y",
			".x##B##",
			"..##M##"
		], 18],
		[[
			"b.##.##",
			"o#.A.S.",
			".#y#.#.",
			"...#o#x",
			"B#..##.",
			"M#F#a.."
		], 27],
		[[
			"b...o..",
			"y##A##.",
			".#.S...",
			".xo#x##",
			"##.B..a",
			"##x#C##",
			"c.F#M##"
		], 30],
		[[
			"o#M#..c",
			".#C#y##",
			"x..#B#b",
			"#.#..A.",
			"...#F#x",
			".##S...",
			"ay..##o"
		], 31],
		[[
			"..a#...",
			".#.#.#.",
			"...S.Fb",
			".#.#.#.",
			"...A.#.",
			"###B##.",
			"###M###"
		], 12],
		[[
			"##M##",
			"##B##",
			"..A..",
			".###.",
			"...x.",
			".#F#.",
			"a.S.b"
		], 14],
		[[
			"a...##",
			".##o##",
			".#...M",
			"..S#BA",
			".#.#.b",
			"o.Fx.."
		], 19],
		[[
			"###M###",
			"#..B..#",
			"#.#.#x#",
			"y......",
			".#.A.#F",
			"b#.S.#a"
		], 22],
		[[
			"o.#a.o",
			"#.###.",
			".F....",
			"#S#.##",
			"#.#ABM",
			"..xy##",
			".b..##"
		], 17],
		[[
			".#..F",
			".A.#.",
			".#..a",
			"M#S##",
			".#.x.",
			".B.#.",
			".#..b"
		], 20],
		[[
			".F.S...",
			".##.##.",
			"...B...",
			"b#.#x#a",
			".#.A.#.",
			"#..M..#"
		], 23],
		[[
			"a...o#",
			".#x#..",
			"y#.F..",
			"...#S.",
			"##...#",
			"MBA#..",
			"##..bo"
		], 19],
		[[
			"aM#..b",
			".BA.#.",
			".#.FS.",
			"...#.."
		], 20],
		[[
			"o##M###",
			"b.B.A.o",
			"#.#x#.#",
			"...S...",
			"..#.#..",
			".#aF.#."
		], 13],
		[[
			".Fa##",
			".####",
			"..SAM",
			".#.##",
			"...##"
		], 13],
		[[
			"#..##",
			"M#..a",
			".x.#x",
			"A###F",
			"..Sx.",
			"#####"
		], 16],
		[[
			"####.b",
			"##..A#",
			"##.#.#",
			"MB..S#",
			"##.#.F",
			"##..y#",
			"####a#"
		], 18],
		[[
			"..b...",
			".##Ax.",
			".#..##",
			"S##.##",
			"...FBM",
			".##.##",
			"a.y.##"
		], 14],
		[[
			"M#.#a..",
			"B#..##.",
			"...#o#x",
			".#y#.#.",
			"o#.A.SF",
			"b.##.##"
		], 20],
		[[
			"c..#M##",
			"##x#C##",
			"##.B..a",
			"..o#x##",
			".#.S...",
			"y##A##.",
			"bF..o.."
		], 30],
		[[
			"c#b.xFo",
			".##A#.#",
			".yB...#",
			"###.#Sy",
			"MC.#.#.",
			"##...#y",
			"o.x#..a"
		], 31],
		[[
			"...#a..",
			".#.#.#.",
			"b..S...",
			".#F#.#.",
			".#.A...",
			".##B###",
			"###M###"
		], 12],
		[[
			"a....##",
			".#.#y##",
			"S..#ABM",
			".#x#.##",
			"b.F..##"
		], 14],
		[[
			"##...a",
			"##o##.",
			"M...#.",
			"AB#S.F",
			"by#.#.",
			"..x..o"
		], 19],
		[[
			"###..a",
			"#.x.##",
			"#.#...",
			"MB.FAS",
			"#.#...",
			"#...##",
			"###..b"
		], 22],
		[[
			"o..#M##",
			".#.#B##",
			"a#.FA..",
			"##.##x.",
			"...S..b",
			"o#.##.."
		], 17],
		[[
			"...M...",
			"#B###A#",
			".x.SF..",
			".#x#.#.",
			"b..#a.."
		], 14],
		[[
			"...S...",
			".##.##.",
			"...B...",
			"a#x#.#b",
			".#.A.#.",
			"#..M.F#"
		], 25],
		[[
			"##..bo",
			"MBA#..",
			"##...#",
			"...#SF",
			".#....",
			".#x#..",
			"a...o#"
		], 19],
		[[
			"...b",
			".S#.",
			"#F..",
			"..A#",
			".#BM",
			"...a"
		], 20],
		[[
			"###M##o",
			"o.A.B.b",
			"#.#.#.#",
			"..FS...",
			"..#.#..",
			".#..a#."
		], 13],
		[[
			".F...",
			".#.#.",
			".yS#a",
			"##A##",
			"##M##"
		], 14],
		[[
			"#..##",
			"M#..a",
			".x.#.",
			"A###.",
			"..SxF",
			"#####"
		], 14],
		[[
			"##.###b",
			"a..S.A.",
			"#.#.#.#",
			"#.F...#",
			"###B###",
			"###M###"
		], 14],
		[[
			"MB.#o",
			"##...",
			"####A",
			".xo..",
			".###S",
			".#F..",
			"a#.b."
		], 25],
		[[
			"b.##.##",
			"o#.A.S.",
			".#y#.#.",
			"yF.#o#x",
			"B#..##.",
			"M#.#a.."
		], 21],
		[[
			"##M#..c",
			"##C#x##",
			"a..B.##",
			"##x#o..",
			"F..S.#.",
			".##A##y",
			"..o...b"
		], 30],
		[[
			"o.x.b#c",
			"#.#A##.",
			"#...By.",
			".S#F###",
			".#.#.CM",
			"y#..y##",
			"a..#x.o"
		], 31],
		[[
			"###M###",
			".##B###",
			"y#.A...",
			".#.#.#.",
			"b..S...",
			".#.#F#.",
			"...#a.."
		], 12],
		[[
			"##....b",
			"##.#x#.",
			"MBA#..S",
			"##.#.#.",
			"##F...a"
		], 14],
		[[
			".Fx..o",
			"b.#.#.",
			"AB#S..",
			"M...#x",
			"##o##.",
			"##...a"
		], 20],
		[[
			"###M###",
			"#..B..#",
			"#x#.#.#",
			"..F....",
			".#.A.#.",
			"a#.S.#b"
		], 22],
		[[
			"o.a#.o",
			".###.#",
			".F..x.",
			"##.#S#",
			"MBA#.#",
			"##.x..",
			"##..b."
		], 20],
		[[
			"...MF..",
			"#A###B#",
			"...S...",
			".#.#x#.",
			"..a#..b"
		], 16],
		[[
			"#.aF..",
			".##.#.",
			"..x.#.",
			"MA#B.S",
			"....#.",
			".##.#.",
			"#.b..."
		], 23],
		[[
			"##..bo",
			"MBA#..",
			"##..F#",
			"...#S.",
			".#....",
			".#x#..",
			"a...o#"
		], 19],
		[[
			"...b",
			".S#.",
			"#...",
			"..A#",
			".#BM",
			"..Fa"
		], 20],
		[[
			"..F#o#",
			"#....#",
			".#.#A#",
			"..S..M",
			"a#.#B#",
			"#....#",
			"...#bo"
		], 17],
		[[
			".....",
			".#.#.",
			"a#S.F",
			"##A##",
			"##M##"
		], 13],
		[[
			"#xA.M#",
			"#.#x#.",
			"#S#...",
			"#x##.#",
			"#.F.a#"
		], 14],
		[[
			"###M###",
			"###B###",
			"#.....#",
			"#.#.#.#",
			".A.S.Fa",
			"b###.##"
		], 14],
		[[
			"a.yF##",
			".##.##",
			"....BM",
			"S##.##",
			".#..##",
			".##Ax.",
			"..b..."
		], 18],
		[[
			"a...##M",
			"###x##B",
			"..#o#..",
			"b.#.#F#",
			"y.S.A.o"
		], 23],
		[[
			"#.Fx..",
			"#S###.",
			"...o#a",
			"#A##.#",
			"#.y...",
			".##.##",
			"bo..BM"
		], 20],
		[[
			"..o.F.b",
			".##A##y",
			"...S.#.",
			"##x#o..",
			"a..B.##",
			"##C#x##",
			"##M#..c"
		], 30],
		[[
			"o##..ya",
			"...S##.",
			"x#.#...",
			"yA.F#.#",
			"b#B#..x",
			"##y#C#.",
			"c..#M#o"
		], 31],
		[[
			"...#aF.",
			".#.#.#y",
			"b..S...",
			".#.#.#.",
			".#.A...",
			".##B###",
			"###M###"
		], 18],
		[[
			"##....a",
			"##.#.#F",
			"MBA#..S",
			"##.#x#.",
			"##....b"
		], 14],
		[[
			"##MAb.",
			"##.B.F",
			".o.##x",
			".#.S..",
			".##.#.",
			"a....o"
		], 19],
		[[
			"a#.S.#b",
			".#.A.#.",
			"..x....",
			"#x#.#.#",
			"#.FB..#",
			"###M###"
		], 25],
		[[
			".b..##",
			"..x.##",
			"#.#ABM",
			"#S#F##",
			"..y...",
			"#.###.",
			"o.#a.o"
		], 17],
		[[
			"..a#..b",
			".#.#x#.",
			"...S..F",
			"#A###B#",
			"...Mx.."
		], 14],
		[[
			"...b.#",
			".#.##.",
			".#....",
			"S.B#AM",
			".#.x..",
			".#.##.",
			"...aF#"
		], 27],
		[[
			"#o...a",
			"..#x#.",
			"....#.",
			".S#...",
			"#.F.##",
			"..#ABM",
			"ob..##"
		], 19],
		[[
			"###M##o",
			"o.A.B.b",
			"#.#y#.#",
			"...S...",
			"..#.#..",
			"F#..a#."
		], 21],
		[[
			".....",
			"F#.#.",
			"..S#a",
			"##A##",
			"##M##"
		], 14],
		[[
			"#...a#",
			"#x##.#",
			"#S#...",
			"#.#x#.",
			"#FA.M#"
		], 14],
		[[
			"####.b",
			"##..A#",
			"##.#F#",
			"MB..S#",
			"##.#..",
			"##y..#",
			"####a#"
		], 14],
		[[
			"..b...",
			".##Ax.",
			".#..##",
			"S##.##",
			"..F.BM",
			".##.##",
			"a.y.##"
		], 14],
		[[
			"MB.#o",
			"##...",
			"####A",
			".xo..",
			"F###S",
			".#...",
			"a#.by"
		], 23],
		[[
			"bF##.##",
			"o#.A.S.",
			".#y#.#.",
			"...#o#x",
			"B#..##.",
			"M#.#a.."
		], 25],
		[[
			"by..##c",
			".##.##.",
			".#.o.x.",
			".AS#B##",
			"o#.x.CM",
			".#F#.##",
			"x..#a##"
		], 30],
		[[
			"o.x.b#c",
			"#.#A##.",
			"#F..Byx",
			".S#.###",
			".#.#.CM",
			"y#...##",
			"a..#x.o"
		], 31],
		[[
			"###M###",
			".##B###",
			".#.A...",
			".#.#.#.",
			"b..S...",
			".#.#.#.",
			"..F#ax."
		], 16],
		[[
			"bF...##",
			".#x#.##",
			"S..#ABM",
			".#.#.##",
			"a....##"
		], 14],
		[[
			"##...a",
			"##o##.",
			"M.F.#.",
			"AB#Sy.",
			"b.#.#.",
			"..x..o"
		], 19],
		[[
			"b#.S.#a",
			".#.A.#.",
			".......",
			"#.#F#x#",
			"#..B..#",
			"###M###"
		], 22],
		[[
			"..a#..b",
			".#.#x#.",
			"...S.F.",
			"#A###B#",
			"...M..."
		], 14],
		[[
			"#.b...",
			".##.#.",
			"....#.",
			"MA#B.S",
			"..x.#.",
			"F##.#.",
			"#.a..."
		], 25],
		[[
			"o.#...#",
			"b.xS..o",
			".#.#.#.",
			".A...x.",
			"#B#.##F",
			"#M#...a"
		], 20],
		[[
			"aM#y.b",
			".BA.#.",
			".#.FS.",
			"...#.."
		], 20],
		[[
			"#o#...",
			"#....#",
			"#A#.#.",
			"M..SF.",
			"#B#.#a",
			"#....#",
			"ob#..."
		], 13],
		[[
			"#####",
			".xS..",
			".###A",
			".#.x.",
			"a..#M",
			"##F.#"
		], 20],
		[[
			"..b...",
			".##Ax.",
			".#..##",
			"S##.##",
			".F..BM",
			".##.##",
			"a.y.##"
		], 14],
		[[
			"o#.BM",
			"...##",
			"A####",
			".Fox.",
			"S###.",
			"...#.",
			".b.#a"
		], 23],
		[[
			"b.##.##",
			"o#.A.S.",
			".#y#.#.",
			"...#o#x",
			"B#..##.",
			"M#.#a.F"
		], 20],
		[[
			"b...o..",
			"y##A##y",
			".#.S...",
			"F.o#x##",
			"##.B..a",
			"##x#C##",
			"c..#M##"
		], 34],
		[[
			"c#b.xFo",
			".##A#.#",
			".yB...#",
			"###.#S.",
			"MC.#.#.",
			"##...#y",
			"o.x#..a"
		], 31],
		[[
			"#...b..",
			"####.#.",
			"##x....",
			"MBA#S##",
			"##....a",
			"##.#.#.",
			"##F...."
		], 16],
		[[
			"##....b",
			"##F#x#.",
			"MBA#..S",
			"##.#x#.",
			"##....a"
		], 14],
		[[
			"b#.S.#a",
			".#.A.#.",
			".....F.",
			"#x#.#x#",
			"#..B..#",
			"###M###"
		], 22],
		[[
			"##M#..o",
			"##B#.#.",
			"..A.F#a",
			".x##.##",
			"b..S...",
			"..##.#o"
		], 17],
		[[
			"..a#.xb",
			".#.#x#.",
			"...S...",
			"#A###B#",
			"..FM..."
		], 14],
		[[
			"...S...",
			".##.##.",
			"...B...",
			"b#.#x#a",
			".#.A.#F",
			"#..M..#"
		], 27],
		[[
			"ob.x##",
			"..#ABM",
			"#...##",
			".S#...",
			"...F#.",
			"..#x#.",
			"#o...a"
		], 19],
		[[
			"b..#Ma",
			".#.AB.",
			".S..#.",
			"F.#..."
		], 21],
		[[
			"o##M###",
			"b.B.A.o",
			"#.#.#.#",
			"...S...",
			"..#.#..",
			"F#a..#."
		], 21],
		[[
			"##..#",
			"a..#M",
			".#.xF",
			".###A",
			".xSx.",
			"#####"
		], 14],
		[[
			"###M###",
			"###B###",
			"#...y.#",
			"#.#.#.#",
			".AFS..a",
			"b###.##"
		], 14],
		[[
			"..Fb..",
			".xA##.",
			"##..#.",
			"##.##S",
			"MB....",
			"##.##.",
			"##xy.a"
		], 20],
		[[
			"a...##M",
			"###x##B",
			"..#o#..",
			"b.#.#F#",
			"..S.A.o"
		], 23],
		[[
			"..a#.#M",
			".##..#B",
			"x#o#...",
			".#y#y#F",
			".S.A.#o",
			"##.##.b"
		], 21],
		[[
			"b...oF.",
			"y##A##.",
			".#.S...",
			"..o#x##",
			"##.B..a",
			"##x#C##",
			"c..#M##"
		], 30],
		[[
			"o#M#..c",
			".#C#y##",
			"x..#B#b",
			"#.#..A.",
			"...#.#x",
			".##SF..",
			"ay..##o"
		], 31],
		[[
			"..a#...",
			".#.#.#.",
			"...S..b",
			".#.#.#F",
			"...A.#.",
			"###B##.",
			"###M###"
		], 18],
		[[
			"bFS.a",
			".#.#.",
			".x...",
			".###.",
			"..A..",
			"##B##",
			"##M##"
		], 14],
		[[
			"o..x..",
			".#.#.b",
			"..S#BA",
			".#...M",
			".##o##",
			"a..F##"
		], 23],
		[[
			"###M###",
			"#..B..#",
			"#.#.#x#",
			".....F.",
			".#.A.#.",
			"b#.S.#a"
		], 22],
		[[
			"##..b.",
			"##.x..",
			"MBA#.#",
			"##.#S#",
			"...F..",
			".###.#",
			"o.a#.o"
		], 17],
		[[
			"...#.",
			".#.A.",
			"a..#.",
			"##S#M",
			".x.#F",
			".#.B.",
			"b..#."
		], 16],
		[[
			"#..M..#",
			".#.A.#.",
			"a#x#.#b",
			"...B...",
			".##.##F",
			"...S.y."
		], 24],
		[[
			"o.#...#",
			"b..S..o",
			".#.#F#.",
			".A...x.",
			"#B#.##.",
			"#M#...a"
		], 19],
		[[
			"b..#Ma",
			".#.AB.",
			".S..#.",
			"F.#..y"
		], 21],
		[[
			"#o#...",
			"#....#",
			"#A#.#.",
			"M..S..",
			"#B#.#a",
			"#F...#",
			"ob#..."
		], 13],
		[[
			"##M##",
			"##A##",
			".FS#a",
			".#.#.",
			"y...."
		], 13],
		[[
			"##F.#",
			"a..#M",
			".#.x.",
			".###A",
			".xS..",
			"#####"
		], 20],
		[[
			"b.####",
			"#A..##",
			"#.#.##",
			"#S..BM",
			"..#F##",
			"#...##",
			"#a####"
		], 14],
		[[
			"...S..a",
			".###.#.",
			"b#.#.#y",
			".A.....",
			".x##B##",
			"F.##M##"
		], 24],
		[[
			".b.#a",
			"...#.",
			"S###.",
			"..ox.",
			"A####",
			".F.##",
			"o#.BM"
		], 23],
		[[
			"bo..BM",
			".##.##",
			"#.yF..",
			"#A##.#",
			"...o#a",
			"#S###.",
			"#..x.."
		], 23],
		[[
			"##a#...",
			"##.#.#.",
			"MC.x.#o",
			"##B#SA.",
			".x.o.#.",
			"F##.##.",
			"c##..yb"
		], 30],
		[[
			"ay..##o",
			".##S...",
			"...#.#x",
			"#.#..A.",
			"x..#B#b",
			".#C#y##",
			"o#M#.Fc"
		], 31],
		[[
			"...#a..",
			".#.#.#.",
			"b..S...",
			".#.#.#.",
			".#FA...",
			".##B###",
			"###M###"
		], 12],
		[[
			"##M##",
			"##B##",
			"..A..",
			".###F",
			".x...",
			".#.#.",
			"b.S.a"
		], 14],
		[[
			"o..x..",
			".#.#.b",
			"..S#BA",
			".#.FyM",
			".##o##",
			"a...##"
		], 19],
		[[
			"###..b",
			"#F..##",
			"#y#...",
			"MB..AS",
			"#.#...",
			"#.x.##",
			"###..a"
		], 23],
		[[
			"o.a#.o",
			".###.#",
			"......",
			"##.#S#",
			"MBA#.#",
			"##.xF.",
			"##..b."
		], 17],
		[[
			"F..M...",
			"#B###A#",
			"...S...",
			".#x#.#y",
			"b..#a.."
		], 18],
		[[
			"#..M..#",
			".#.A.#.",
			"b#.#x#a",
			"...B...",
			".##.##F",
			"...S..."
		], 23],
		[[
			"#o...a",
			".F#x#.",
			"....#.",
			".S#...",
			"#...##",
			"..#ABM",
			"ob..##"
		], 19],
		[[
			"b..#Ma",
			".#.AB.",
			"FS..#.",
			".x#..."
		], 20],
		[[
			"o##M###",
			"b.B.A.o",
			"#.#.#.#",
			"...SF..",
			"..#.#..",
			".#a..#."
		], 13],
		[[
			"##M##",
			"##A##",
			"a#S.y",
			".#.#.",
			"....F"
		], 16],
		[[
			"#####",
			".xS.F",
			".###A",
			".#.x.",
			"a..#M",
			"##..#"
		], 14],
		[[
			"###M###",
			"###B###",
			"#.....#",
			"#y#.#.#",
			"a..S.A.",
			"##F###b"
		], 16],
		[[
			"a..S.F.",
			".#.###.",
			"y#.#.#b",
			".....A.",
			"##B##x.",
			"##M##.."
		], 14],
		[[
			"a#.b.",
			".#...",
			".###S",
			".xo..",
			"####A",
			"##...",
			"MBF#o"
		], 23],
		[[
			"#..x..",
			"#S###.",
			"...o#a",
			"#A##.#",
			"#.y...",
			".##F##",
			"bo..BM"
		], 21],
		[[
			"by..##c",
			".##.##.",
			".#.o.x.",
			".AS#B##",
			"o#.x.CM",
			".#.#.##",
			"..F#a##"
		], 30],
		[[
			"ay..##o",
			".##S...",
			"..F#.#x",
			"#.#..A.",
			"x..#B#b",
			".#C#y##",
			"o#M#..c"
		], 34],
		[[
			"..b.F.#",
			".#.####",
			".....##",
			"##S#ABM",
			"a....##",
			".#.#.##",
			".....##"
		], 20],
		[[
			"##M##",
			"##B##",
			".FA..",
			".###.",
			".y.x.",
			".#.#.",
			"a.S.b"
		], 14],
		[[
			"##MAb.",
			"##FB..",
			".o.##x",
			".#.S..",
			".##.#.",
			"a....o"
		], 19],
		[[
			"b..###",
			"##F..#",
			"...#.#",
			"SA..BM",
			"...#.#",
			"##.x.#",
			"a..###"
		], 22],
		[[
			"..##.#o",
			"b..S...",
			".x##.##",
			"..A.F#a",
			"##B#.#.",
			"##M#..o"
		], 17],
		[[
			"...M.F.",
			"#B###A#",
			"...S...",
			".#x#.#.",
			"b..#a.."
		], 14],
		[[
			"...b.#",
			".#F##.",
			".#...y",
			"S.B#AM",
			".#.x..",
			".#.##.",
			"...a.#"
		], 23],
		[[
			"...a",
			"F#BM",
			"..A#",
			"#...",
			".S#.",
			"...b"
		], 20],
		[[
			"...#o#",
			"#..F.#",
			".#.#A#",
			"..S..M",
			"a#y#B#",
			"#....#",
			"...#bo"
		], 15],
		[[
			"#a..F#",
			"#y##x#",
			"...#S#",
			".#x#.#",
			"#M.A.#"
		], 14],
		[[
			"###M###",
			"###B###",
			"#...F.#",
			"#.#.#.#",
			"a..S.A.",
			"##.###b"
		], 14],
		[[
			"...b..",
			".xA##.",
			"##..#.",
			"##.##S",
			"MB....",
			"##F##.",
			"##.y.a"
		], 16],
		[[
			"..x.F#",
			".###S#",
			"a#o...",
			"#.##A#",
			"..yy.#",
			"##.##.",
			"MB..ob"
		], 20],
		[[
			"##M#..c",
			"##C#x##",
			"a..B.##",
			"##x#o..",
			"...S.#.",
			".##A##y",
			"..o..Fb"
		], 30],
		[[
			"c..#M#o",
			"##y#C#.",
			"b#B#..x",
			".A..#.#",
			"x#.#...",
			".F.S##.",
			"o##..ya"
		], 31],
		[[
			"#...b..",
			"####.#.",
			"##..F..",
			"MBA#S##",
			"##....a",
			"##.#.#.",
			"##....."
		], 12],
		[[
			"a.S.b",
			".#.#.",
			"...x.",
			".###F",
			"..A..",
			"##B##",
			"##M##"
		], 14],
		[[
			"a.y..o",
			".##F#.",
			".#.S..",
			".o.##x",
			"##.B..",
			"##MAb."
		], 19],
		[[
			"a..###",
			"##.x.#",
			"y..#.#",
			"SA..BM",
			"...#F#",
			"##...#",
			"b..###"
		], 23],
		[[
			"..##.#o",
			"bF.S...",
			".x##y##",
			"..A..#a",
			"##B#.#.",
			"##M#..o"
		], 17],
		[[
			"...M...",
			"#A###B#",
			"...S.F.",
			".#.#x#.",
			"..a#..b"
		], 14],
		[[
			"ob..##",
			"..#ABM",
			"#...##",
			".S#...",
			"....#.",
			"..#x#.",
			"#o.F.a"
		], 19],
		[[
			"..#...",
			".S..#.",
			".#.AB.",
			"b.F#Ma"
		], 21],
		[[
			"...#bo",
			"#.F..#",
			"a#.#B#",
			"..S..M",
			".#.#A#",
			"#....#",
			"...#o#"
		], 13],
		[[
			"##a..",
			"####.",
			"MAS..",
			"##.#.",
			"##..F"
		], 16],
		[[
			"###M###",
			"###B###",
			"#.....#",
			"#.#.#F#",
			".A.S..a",
			"b###.##"
		], 16],
		[[
			"..b...",
			".##Ax.",
			".#.F##",
			"S##.##",
			"....BM",
			".##.##",
			"a.y.##"
		], 18],
		[[
			"a...##M",
			"###x##B",
			"y.#o#..",
			"b.#.#.#",
			"..S.AFo"
		], 23],
		[[
			"..x..#",
			".###S#",
			"a#o...",
			"#.##A#",
			".F.y.#",
			"##.##.",
			"MB..ob"
		], 25],
		[[
			"#.F.b..",
			"####.#.",
			"##.....",
			"MBA#S##",
			"##....a",
			"##.#.#.",
			"##....."
		], 20],
		[[
			"b....##",
			".#x#.##",
			"S..#ABM",
			".#F#.##",
			"a....##"
		], 14],
		[[
			"a...##",
			".##o##",
			".#...M",
			"F.S#BA",
			"x#.#.b",
			"o..x.."
		], 19],
		[[
			"a..###",
			"##.x.#",
			"...#.#",
			"SA..BM",
			"F..#.#",
			"##...#",
			"b..###"
		], 22],
		[[
			"b..#.",
			".#.B.",
			".xx#.",
			"##S#M",
			"a..#.",
			".#.A.",
			"..F#."
		], 17],
		[[
			"...S...",
			".##.##.",
			"F..B.y.",
			"b#.#x#a",
			".#.A.#.",
			"#..M..#"
		], 23],
		[[
			"ob..##",
			"..#ABM",
			"#...##",
			".S#...",
			".F..#.",
			"..#x#.",
			"#o...a"
		], 19],
		[[
			"...#bo",
			"#....#",
			"a#.#B#",
			"..S..M",
			".#.#A#",
			"#.F..#",
			"...#o#"
		], 15],
		[[
			"##a..",
			"####.",
			"MAS..",
			"##.#.",
			"##F.."
		], 13],
		[[
			"#####",
			"..Sx.",
			"A###.",
			".x.#F",
			"M#y.a",
			"#..##"
		], 14],
		[[
			"b.####",
			"#A..##",
			"#.#.##",
			"#S..BM",
			"..#.##",
			"#..F##",
			"#a####"
		], 16],
		[[
			"..bF..",
			".##Ax.",
			".#..##",
			"S##.##",
			"....BM",
			".##.##",
			"a.y.##"
		], 20],
		[[
			".b.#a",
			"x..#.",
			"S###.",
			"F.ox.",
			"A####",
			"...##",
			"o#.BM"
		], 24],
		[[
			"M#F#a..",
			"B#..##.",
			"...#o#x",
			".#y#.#.",
			"o#.A.S.",
			"by##.##"
		], 27],
		[[
			"##M#..c",
			"##C#x##",
			"a..B.##",
			"##x#o..",
			"...S.#.",
			".##A##y",
			"..oF..b"
		], 30],
		[[
			"aF.#x.o",
			"y#...##",
			".#.#.CM",
			".S#.###",
			"#...By.",
			"#.#A##.",
			"o.x.b#c"
		], 32],
		[[
			"###M###",
			".##B###",
			".#.A...",
			".#.#.#.",
			"b..S.F.",
			".#.#.#.",
			"...#a.."
		], 14],
		[[
			"a...F##",
			".#.#.##",
			"S..#ABM",
			"x#x#.##",
			"b....##"
		], 15],
		[[
			"..x..o",
			"b.#.#F",
			"AB#S..",
			"M...#.",
			"##o##.",
			"##..xa"
		], 19],
		[[
			"##M#..o",
			"##B#.#.",
			"..A..#a",
			".x##y##",
			"b..S...",
			"..##F#o"
		], 19],
		[[
			".#...",
			".A.#.",
			".#..a",
			"M#S##",
			".#.x.",
			".B.#.",
			"F#..b"
		], 18],
		[[
			"#..M..#",
			".#.A.#.",
			"a#x#.#b",
			"...B...",
			".##.##.",
			"...SF.."
		], 23],
		[[
			"a...#M#",
			".##.#B#",
			".x...A.",
			".#.#.#.",
			"o..S..b",
			"#..F#.o"
		], 19],
		[[
			"b.F.",
			".#S.",
			"...#",
			"#A..",
			"MB#.",
			"a..."
		], 20],
		[[
			"#o#...",
			"#....#",
			"#A#.#.",
			"M..S..",
			"#B#.#a",
			"#.F..#",
			"ob#.y."
		], 13],
		[[
			"...##",
			".#.##",
			"y.SAM",
			"F####",
			"..a##"
		], 15],
		[[
			"#.AFM#",
			"#.#x#.",
			"#S#...",
			"#x##.#",
			"#...a#"
		], 14],
		[[
			"####.b",
			"##y.A#",
			"##.#.#",
			"MB..S#",
			"##.#..",
			"##..F#",
			"####a#"
		], 14],
		[[
			"a.y.##",
			".##.##",
			"....BM",
			"S##.##",
			".#.F##",
			".##Ax.",
			"..b..."
		], 18],
		[[
			"..S.A.o",
			"b.#F#.#",
			"..#o#..",
			"###x##B",
			"a...##M"
		], 23],
		[[
			"..a#.#M",
			".##..#B",
			"x#o#...",
			".#.#y#.",
			".SFA.#o",
			"##.##.b"
		], 20],
		[[
			"b...o..",
			"y##A##.",
			".#.S...",
			"F.o#x##",
			"##.B..a",
			"##x#C##",
			"c..#M##"
		], 34],
		[[
			"o.x.b#c",
			"#.#A##.",
			"#...By.",
			".S#.###",
			".#.#.CM",
			"y#...##",
			"a.F#x.o"
		], 32],
		[[
			"..a#...",
			".#x#.#.",
			"...S..b",
			".#F#.#.",
			"...A.#.",
			"###B##.",
			"###M###"
		], 12],
		[[
			"a....##",
			"y#.#.##",
			"S..#ABM",
			".#x#F##",
			"b....##"
		], 14],
		[[
			"o..x..",
			".#.#.b",
			"..S#BA",
			".#...M",
			"F##o##",
			"a...##"
		], 19],
		[[
			"a#.S.#b",
			".#.A.#.",
			".......",
			"#x#.#x#",
			"#.FB..#",
			"###M###"
		], 24],
		[[
			"..##y#o",
			"b..S..F",
			".x##.##",
			"..A..#a",
			"##B#.#.",
			"##M#..o"
		], 17],
		[[
			"...M..F",
			"#A###B#",
			"...S...",
			"y#.#x#.",
			"..a#..b"
		], 18],
		[[
			"...S...",
			".##.##.",
			"F.xB...",
			"a#x#.#b",
			".#.A.#.",
			"#..M..#"
		], 23],
		[[
			"ob..##",
			"..#ABM",
			"#...##",
			".S#F..",
			"....#.",
			"..#x#.",
			"#o...a"
		], 19],
		[[
			"aM#y.b",
			".BA.#.",
			"F#..S.",
			"...#.."
		], 20],
		[[
			"...#o#",
			"#....#",
			".#.#A#",
			"..S.FM",
			"a#.#B#",
			"#....#",
			"...#bo"
		], 13],
		[[
			"..yF.",
			".#.#.",
			"a#S..",
			"##A##",
			"##M##"
		], 16],
		[[
			"####.b",
			"##..A#",
			"##.#.#",
			"MB.FS#",
			"##.#..",
			"##...#",
			"####a#"
		], 14],
		[[
			"...S..a",
			".###.#.",
			"b#.#.#y",
			".A....F",
			".x##B##",
			"..##M##"
		], 18],
		[[
			"..a#.#M",
			".##..#B",
			"x#o#.F.",
			".#.#y#.",
			".S.A.#o",
			"##.##.b"
		], 21],
		[[
			"##M#.Fc",
			"##C#x##",
			"a..B.##",
			"##x#o..",
			".y.S.#.",
			".##A##y",
			"..o...b"
		], 30],
		[[
			"o.x.b#c",
			"#.#A##.",
			"#...By.",
			".S#.###",
			".#.#.CM",
			"y#...##",
			"aF.#x.o"
		], 32],
		[[
			"##M##",
			"##B##",
			"x.A..",
			".###F",
			".x...",
			".#.#.",
			"b.S.a"
		], 14],
		[[
			"a....o",
			".##.#.",
			"x#.S.F",
			".o.##x",
			"##.B..",
			"##MAb."
		], 19],
		[[
			"o#.##..",
			"...S..b",
			"##.##xF",
			"a#..A..",
			".#.#B##",
			"o..#M##"
		], 18],
		[[
			".#..b",
			".B.#.",
			".#.x.",
			"M#S##",
			".#.Fa",
			".A.#.",
			".#..."
		], 14],
		[[
			"#..M..#",
			".#.A.#.",
			"b#.#x#a",
			"..FB...",
			".##.##.",
			"...S..x"
		], 24],
		[[
			"#o...a",
			"..#x#.",
			"....#.",
			".S#..F",
			"#...##",
			"..#ABM",
			"ob..##"
		], 22],
		[[
			"...b",
			"FS#x",
			"#...",
			"..A#",
			".#BM",
			"...a"
		], 21],
		[[
			"###M##o",
			"o.A.B.b",
			"#F#.#.#",
			"...Sy..",
			"..#.#..",
			".#..a#."
		], 15],
		[[
			"#####",
			"FxSy.",
			".###A",
			".#.x.",
			"a..#M",
			"##..#"
		], 14],
		[[
			"##.y.a",
			"##.##.",
			"MB....",
			"##F##S",
			"##..#.",
			".xA##.",
			"...b.."
		], 16],
		[[
			".b.#a",
			"...#F",
			"S###.",
			"..ox.",
			"A####",
			"...##",
			"o#.BM"
		], 23],
		[[
			"#..xy.",
			"#S###.",
			"...o#a",
			"#A##.#",
			"#.y..F",
			".##.##",
			"bo..BM"
		], 27],
		[[
			"b...o..",
			"y##A##.",
			".#.S.F.",
			"..o#x##",
			"##.B.ya",
			"##x#C##",
			"c..#M##"
		], 31],
		[[
			"o#M#..c",
			".#C#y##",
			"x..#B#b",
			"#.#..Ax",
			"...#.#x",
			".##S..F",
			"ay..##o"
		], 36],
		[[
			"##.....",
			"##F#.#.",
			"##....a",
			"MBA#S##",
			"##.....",
			"####.#.",
			"#...b.."
		], 14],
		[[
			"a....##",
			"F#.#.##",
			"S..#ABM",
			"y#x#.##",
			"b....##"
		], 14],
		[[
			"##MAb.",
			"##.B..",
			".o.##x",
			".#.S..",
			".##F#.",
			"a....o"
		], 19],
		[[
			"b..###",
			"##...#",
			"...#.#",
			"SA..BM",
			"..F#.#",
			"##.x.#",
			"a..###"
		], 22],
		[[
			"o#.##..",
			"...S..b",
			"##.##x.",
			"a#..A.F",
			".#.#B##",
			"o..#M##"
		], 18],
		[[
			"...M...",
			"#B###A#",
			"..FS...",
			".#x#.#.",
			"b..#a.."
		], 14],
		[[
			"...S...",
			".##.##.",
			"...B...",
			"b#F#x#a",
			".#.A.#.",
			"#..M..#"
		], 23],
		[[
			"a...",
			"MB#.",
			"#A..",
			"...#",
			".#S.",
			"b..F"
		], 21],
		[[
			"###M##o",
			"o.A.B.b",
			"#.#.#.#",
			"...S..F",
			"..#.#..",
			".#..a#."
		], 17],
		[[
			".....",
			".#.#.",
			".FS#a",
			"##A##",
			"##M##"
		], 13],
		[[
			"#a.F.#",
			"#.##x#",
			"...#S#",
			".#x#.#",
			"#M.A.#"
		], 14],
		[[
			"####.b",
			"##F.A#",
			"##.#.#",
			"MB..S#",
			"##.#..",
			"##...#",
			"####a#"
		], 16],
		[[
			"##.y.a",
			"##.##.",
			"MB....",
			"##.##S",
			"##..#.",
			".xA##.",
			"Fy.b.."
		], 24],
		[[
			"o.A.S..",
			"#.#.#.b",
			"..#o#F.",
			"B##x###",
			"M##...a"
		], 25],
		[[
			"MB..ob",
			"##.##.",
			"...y.#",
			"#.##A#",
			"a#o...",
			".###S#",
			"F.x..#"
		], 20],
		[[
			"by..##c",
			".##.##.",
			"F#.o.x.",
			".AS#B##",
			"o#.x.CM",
			".#.#.##",
			"...#a##"
		], 30],
		[[
			"o##..ya",
			"...S##.",
			"x#.#...",
			".A..#F#",
			"b#B#..x",
			"##y#C#.",
			"c..#M#o"
		], 32],
		[[
			"##.....",
			"##.#.#.",
			"##....a",
			"MBA#S##",
			"##.F...",
			"####.#.",
			"#...b.."
		], 12],
		[[
			"##....a",
			"##F#.#.",
			"MBA#..S",
			"##.#x#.",
			"##....b"
		], 14],
		[[
			"..x..o",
			"b.#.#.",
			"AB#S..",
			"M..F#.",
			"##o##.",
			"##x..a"
		], 19],
		[[
			"###..a",
			"#.x.##",
			"#.#...",
			"MB..AS",
			"#F#...",
			"#...##",
			"###..b"
		], 23],
		[[
			"o.a#.o",
			".###.#",
			"......",
			"##.#S#",
			"MBA#F#",
			"##.x..",
			"##..b."
		], 17],
		[[
			"b..#a.F",
			".#x#.#.",
			"...S...",
			"#B###A#",
			"...M..."
		], 20],
		[[
			"...S...",
			".##.##.",
			"...B...",
			"a#x#x#b",
			".#.A.#.",
			"#..M.F#"
		], 25],
		[[
			"#o...a",
			"..#x#.",
			"F...#.",
			".S#...",
			"#...##",
			"..#ABM",
			"ob..##"
		], 20],
		[[
			"aM#..b",
			".BAF#.",
			".#..Sx",
			"...#.."
		], 22],
		[[
			".#a..#.",
			"y.#.#..",
			"..FS...",
			"#.#.#.#",
			"b.B.A.o",
			"o##M###"
		], 13],
		[[
			"..a##",
			"y####",
			"..SAM",
			"F#.##",
			"...##"
		], 14],
		[[
			"#a...#",
			"#.##x#",
			".F.#S#",
			".#x#.#",
			"#M.A.#"
		], 18],
		[[
			"##.y.a",
			"##.##.",
			"MB....",
			"##.##S",
			"##..#F",
			".xA##.",
			"...b.."
		], 14],
		[[
			"a#.b.",
			".#..F",
			".###S",
			".xo..",
			"####A",
			"##...",
			"MB.#o"
		], 23],
		[[
			"by.F##c",
			".##.##.",
			".#.o.x.",
			".AS#B##",
			"o#.x.CM",
			".#.#.##",
			"...#a##"
		], 34],
		[[
			"o.x#.Fa",
			"##y..#y",
			"MC.#.#.",
			"###.#S.",
			".yB...#",
			".##A#.#",
			"c#b.x.o"
		], 32],
		[[
			"##.....",
			"##.#.#.",
			"##....a",
			"MBA#S##",
			"##.F...",
			"####.#.",
			"#.y.b.."
		], 12],
		[[
			"b.S.a",
			".#.#.",
			".xF..",
			".###.",
			"..A..",
			"##B##",
			"##M##"
		], 14],
		[[
			"o..x..",
			".#.#Fb",
			"..S#BA",
			".#...M",
			".##o##",
			"a..x##"
		], 19],
		[[
			"b#.S.#a",
			".#FA.#.",
			".......",
			"#.#.#x#",
			"#..B..#",
			"###M###"
		], 22],
		[[
			"#.b...",
			".##.#.",
			"....#.",
			"MA#B.S",
			"..x.#.",
			"F##.#.",
			"#xa..."
		], 25],
		[[
			"a...#M#",
			".##.#B#",
			".x...A.",
			".#.#.#.",
			"oF.S..b",
			"#...#.o"
		], 19],
		[[
			"...#..",
			"F#..S.",
			".BA.#.",
			"aM#..b"
		], 20],
		[[
			"o##M###",
			"b.B.A.o",
			"#.#.#F#",
			"...S...",
			"..#.#..",
			"x#a..#."
		], 15],
		[[
			"#M.A.#",
			".#x#F#",
			"...#S#",
			"#.##x#",
			"#a...#"
		], 14],
		[[
			"b.####",
			"#A..##",
			"#.#F##",
			"#S..BM",
			"..#.##",
			"#...##",
			"#a####"
		], 14],
		[[
			"##M##..",
			"##B##x.",
			".....A.",
			"y#.#.#b",
			".#.###.",
			"a.FS..."
		], 14],
		[[
			".b.#a",
			"..y#.",
			"S###.",
			"..ox.",
			"A####",
			"...##",
			"o#FBM"
		], 23],
		[[
			"MB..ob",
			"##.##.",
			"F..yx#",
			"#.##A#",
			"a#o...",
			".###S#",
			"..x..#"
		], 27],
		[[
			"##a#...",
			"##.#.#.",
			"MC.x.#o",
			"##B#SA.",
			".x.o.#.",
			".##.##F",
			"c##..yb"
		], 30],
		[[
			"o##..ya",
			"...S##.",
			"x#.#...",
			".A..#.#",
			"b#B#.Fx",
			"##y#C#.",
			"c..#M#o"
		], 31],
		[[
			"##.....",
			"##.#.#.",
			"##....a",
			"MBA#S##",
			"##.....",
			"####.#.",
			"#..Fb.."
		], 18],
		[[
			"a....##",
			".#.#.##",
			"S..#ABM",
			".#x#.##",
			"b...F##"
		], 14],
		[[
			"###..a",
			"#.x.##",
			"#.#...",
			"MBFyAS",
			"#.#...",
			"#...##",
			"###..b"
		], 22],
		[[
			".b..##",
			"..x.##",
			"#.#ABM",
			"#S#.##",
			"......",
			"#.###F",
			"o.#a.o"
		], 21]
	];

// game/daily.mjs
	const DAY = 864e5;
	const origin = Date.parse("2026-12-28T00:00:00Z");
	const clock = new Intl.DateTimeFormat("en-CA", {
		timeZone: "America/Sao_Paulo",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	});
	function dayAt(now = Date.now()) {
		const v = Object.fromEntries(clock.formatToParts(now).map((x) => [x.type, x.value]));
		return v.year + "-" + v.month + "-" + v.day;
	}
	const add = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
	const valid$1 = (day) => typeof day === "string" && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && add(day, 0) === day;
	function board(day) {
		if (!valid$1(day)) throw Error("invalid date");
		const index = ((Date.parse(day) - origin) / DAY % deck_default.length + deck_default.length) % deck_default.length;
		const [rows, par] = deck_default[index], s = rows.join("");
		return {
			k: -1,
			name: "Golpe do dia",
			rows,
			w: rows[0].length,
			h: rows.length,
			s,
			par,
			day,
			pads: [...Heist.ids].filter((c) => s.includes(c)),
			moon: s.indexOf("M"),
			start: s.indexOf("S"),
			fish: s.indexOf("F"),
			warp: [s.indexOf("o"), s.lastIndexOf("o")]
		};
	}
	function verify(day, moves) {
		if (!Array.isArray(moves) || !moves.length || moves.length > 256) return null;
		const l = board(day);
		let q = Heist.init(l);
		for (const d of moves) {
			if (!Number.isInteger(d) || d < 0 || d > 4) return null;
			const r = Heist.move(l, q, d);
			if (r.error) return null;
			q = r.state;
		}
		if (!q.won || !q.fish) return null;
		return {
			steps: q.total,
			points: Math.max(10, 100 - 3 * Math.max(0, q.total - l.par))
		};
	}
	const first = "Nina Zeca Bento Mimo Joca Faísca Nala Mel Frida Cacau Chico Dengo Pingo Biscoito Amora Ozzy Fubá Tico Churros Tuca Nino Luma Pipoca Téo Balu Sombra Caju Sushi Pipa Mingau Nori Bibi".split(" ");
	const last = "Lunar Solar Turbo Neon Flash Furtivo Ninja Azul Sideral Veloz Estelar Dourado Rebelde Cósmico Coral Astral Ligeiro Pirata Raio Eclipse Noturno Malandro Roxo Cometa Mistério Relâmpago Pixel Relíquia Travesso Radar Jazz Zen".split(" ");
	function nickname(code) {
		if (!Number.isInteger(code) || code < 0 || code >= 92160) return null;
		return first[code % 32] + " " + last[Math.floor(code / 32) % 32] + " " + (10 + Math.floor(code / 1024));
	}

// arena/client.mjs
	const server = "https://gatuno-lua-9.ifba-5457.chatgpt.site";
	const key = () => Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), (v) => v.toString(16).padStart(2, "0")).join("");
	function endpoint() {
		return (location.hostname === "onecio.github.io" ? server : location.origin) + "/api/arena";
	}
	async function post(msg) {
		const ctl = new AbortController(), time = setTimeout(() => ctl.abort(), 6500);
		try {
			const r = await fetch(endpoint(), {
				method: "POST",
				body: JSON.stringify(msg),
				signal: ctl.signal,
				credentials: "omit",
				referrerPolicy: "no-referrer",
				cache: "no-store"
			});
			const o = await r.json();
			if (!r.ok) throw Object.assign(new Error(o.error || "Conexão interrompida."), { status: r.status });
			return o;
		} finally {
			clearTimeout(time);
		}
	}

// vendor/qrcode.mjs
	var qrcode, QRMode, QRErrorCorrectionLevel, QRMaskPattern, QRUtil, QRMath, qrPolynomial, QRRSBlock, qrBitBuffer, qrNumber, qrAlphaNum, qr8BitByte, qrKanji, byteArrayOutputStream, base64EncodeOutputStream, base64DecodeInputStream, gifImage, createDataURL, stringToBytes;
	var init_qrcode = __esmMin((() => {
		qrcode = function(typeNumber, errorCorrectionLevel) {
			const PAD0 = 236;
			const PAD1 = 17;
			let _typeNumber = typeNumber;
			const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
			let _modules = null;
			let _moduleCount = 0;
			let _dataCache = null;
			const _dataList = [];
			const _this = {};
			const makeImpl = function(test, maskPattern) {
				_moduleCount = _typeNumber * 4 + 17;
				_modules = function(moduleCount) {
					const modules = new Array(moduleCount);
					for (let row = 0; row < moduleCount; row += 1) {
						modules[row] = new Array(moduleCount);
						for (let col = 0; col < moduleCount; col += 1) modules[row][col] = null;
					}
					return modules;
				}(_moduleCount);
				setupPositionProbePattern(0, 0);
				setupPositionProbePattern(_moduleCount - 7, 0);
				setupPositionProbePattern(0, _moduleCount - 7);
				setupPositionAdjustPattern();
				setupTimingPattern();
				setupTypeInfo(test, maskPattern);
				if (_typeNumber >= 7) setupTypeNumber(test);
				if (_dataCache == null) _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
				mapData(_dataCache, maskPattern);
			};
			const setupPositionProbePattern = function(row, col) {
				for (let r = -1; r <= 7; r += 1) {
					if (row + r <= -1 || _moduleCount <= row + r) continue;
					for (let c = -1; c <= 7; c += 1) {
						if (col + c <= -1 || _moduleCount <= col + c) continue;
						if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) _modules[row + r][col + c] = true;
						else _modules[row + r][col + c] = false;
					}
				}
			};
			const getBestMaskPattern = function() {
				let minLostPoint = 0;
				let pattern = 0;
				for (let i = 0; i < 8; i += 1) {
					makeImpl(true, i);
					const lostPoint = QRUtil.getLostPoint(_this);
					if (i == 0 || minLostPoint > lostPoint) {
						minLostPoint = lostPoint;
						pattern = i;
					}
				}
				return pattern;
			};
			const setupTimingPattern = function() {
				for (let r = 8; r < _moduleCount - 8; r += 1) {
					if (_modules[r][6] != null) continue;
					_modules[r][6] = r % 2 == 0;
				}
				for (let c = 8; c < _moduleCount - 8; c += 1) {
					if (_modules[6][c] != null) continue;
					_modules[6][c] = c % 2 == 0;
				}
			};
			const setupPositionAdjustPattern = function() {
				const pos = QRUtil.getPatternPosition(_typeNumber);
				for (let i = 0; i < pos.length; i += 1) for (let j = 0; j < pos.length; j += 1) {
					const row = pos[i];
					const col = pos[j];
					if (_modules[row][col] != null) continue;
					for (let r = -2; r <= 2; r += 1) for (let c = -2; c <= 2; c += 1) if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) _modules[row + r][col + c] = true;
					else _modules[row + r][col + c] = false;
				}
			};
			const setupTypeNumber = function(test) {
				const bits = QRUtil.getBCHTypeNumber(_typeNumber);
				for (let i = 0; i < 18; i += 1) {
					const mod = !test && (bits >> i & 1) == 1;
					_modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
				}
				for (let i = 0; i < 18; i += 1) {
					const mod = !test && (bits >> i & 1) == 1;
					_modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
				}
			};
			const setupTypeInfo = function(test, maskPattern) {
				const data = _errorCorrectionLevel << 3 | maskPattern;
				const bits = QRUtil.getBCHTypeInfo(data);
				for (let i = 0; i < 15; i += 1) {
					const mod = !test && (bits >> i & 1) == 1;
					if (i < 6) _modules[i][8] = mod;
					else if (i < 8) _modules[i + 1][8] = mod;
					else _modules[_moduleCount - 15 + i][8] = mod;
				}
				for (let i = 0; i < 15; i += 1) {
					const mod = !test && (bits >> i & 1) == 1;
					if (i < 8) _modules[8][_moduleCount - i - 1] = mod;
					else if (i < 9) _modules[8][15 - i - 1 + 1] = mod;
					else _modules[8][15 - i - 1] = mod;
				}
				_modules[_moduleCount - 8][8] = !test;
			};
			const mapData = function(data, maskPattern) {
				let inc = -1;
				let row = _moduleCount - 1;
				let bitIndex = 7;
				let byteIndex = 0;
				const maskFunc = QRUtil.getMaskFunction(maskPattern);
				for (let col = _moduleCount - 1; col > 0; col -= 2) {
					if (col == 6) col -= 1;
					while (true) {
						for (let c = 0; c < 2; c += 1) if (_modules[row][col - c] == null) {
							let dark = false;
							if (byteIndex < data.length) dark = (data[byteIndex] >>> bitIndex & 1) == 1;
							if (maskFunc(row, col - c)) dark = !dark;
							_modules[row][col - c] = dark;
							bitIndex -= 1;
							if (bitIndex == -1) {
								byteIndex += 1;
								bitIndex = 7;
							}
						}
						row += inc;
						if (row < 0 || _moduleCount <= row) {
							row -= inc;
							inc = -inc;
							break;
						}
					}
				}
			};
			const createBytes = function(buffer, rsBlocks) {
				let offset = 0;
				let maxDcCount = 0;
				let maxEcCount = 0;
				const dcdata = new Array(rsBlocks.length);
				const ecdata = new Array(rsBlocks.length);
				for (let r = 0; r < rsBlocks.length; r += 1) {
					const dcCount = rsBlocks[r].dataCount;
					const ecCount = rsBlocks[r].totalCount - dcCount;
					maxDcCount = Math.max(maxDcCount, dcCount);
					maxEcCount = Math.max(maxEcCount, ecCount);
					dcdata[r] = new Array(dcCount);
					for (let i = 0; i < dcdata[r].length; i += 1) dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
					offset += dcCount;
					const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
					const modPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1).mod(rsPoly);
					ecdata[r] = new Array(rsPoly.getLength() - 1);
					for (let i = 0; i < ecdata[r].length; i += 1) {
						const modIndex = i + modPoly.getLength() - ecdata[r].length;
						ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
					}
				}
				let totalCodeCount = 0;
				for (let i = 0; i < rsBlocks.length; i += 1) totalCodeCount += rsBlocks[i].totalCount;
				const data = new Array(totalCodeCount);
				let index = 0;
				for (let i = 0; i < maxDcCount; i += 1) for (let r = 0; r < rsBlocks.length; r += 1) if (i < dcdata[r].length) {
					data[index] = dcdata[r][i];
					index += 1;
				}
				for (let i = 0; i < maxEcCount; i += 1) for (let r = 0; r < rsBlocks.length; r += 1) if (i < ecdata[r].length) {
					data[index] = ecdata[r][i];
					index += 1;
				}
				return data;
			};
			const createData = function(typeNumber, errorCorrectionLevel, dataList) {
				const rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);
				const buffer = qrBitBuffer();
				for (let i = 0; i < dataList.length; i += 1) {
					const data = dataList[i];
					buffer.put(data.getMode(), 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber));
					data.write(buffer);
				}
				let totalDataCount = 0;
				for (let i = 0; i < rsBlocks.length; i += 1) totalDataCount += rsBlocks[i].dataCount;
				if (buffer.getLengthInBits() > totalDataCount * 8) throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
				if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) buffer.put(0, 4);
				while (buffer.getLengthInBits() % 8 != 0) buffer.putBit(false);
				while (true) {
					if (buffer.getLengthInBits() >= totalDataCount * 8) break;
					buffer.put(PAD0, 8);
					if (buffer.getLengthInBits() >= totalDataCount * 8) break;
					buffer.put(PAD1, 8);
				}
				return createBytes(buffer, rsBlocks);
			};
			_this.addData = function(data, mode) {
				mode = mode || "Byte";
				let newData = null;
				switch (mode) {
					case "Numeric":
						newData = qrNumber(data);
						break;
					case "Alphanumeric":
						newData = qrAlphaNum(data);
						break;
					case "Byte":
						newData = qr8BitByte(data);
						break;
					case "Kanji":
						newData = qrKanji(data);
						break;
					default: throw "mode:" + mode;
				}
				_dataList.push(newData);
				_dataCache = null;
			};
			_this.isDark = function(row, col) {
				if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) throw row + "," + col;
				return _modules[row][col];
			};
			_this.getModuleCount = function() {
				return _moduleCount;
			};
			_this.make = function() {
				if (_typeNumber < 1) {
					let typeNumber = 1;
					for (; typeNumber < 40; typeNumber++) {
						const rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
						const buffer = qrBitBuffer();
						for (let i = 0; i < _dataList.length; i++) {
							const data = _dataList[i];
							buffer.put(data.getMode(), 4);
							buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber));
							data.write(buffer);
						}
						let totalDataCount = 0;
						for (let i = 0; i < rsBlocks.length; i++) totalDataCount += rsBlocks[i].dataCount;
						if (buffer.getLengthInBits() <= totalDataCount * 8) break;
					}
					_typeNumber = typeNumber;
				}
				makeImpl(false, getBestMaskPattern());
			};
			_this.createTableTag = function(cellSize, margin) {
				cellSize = cellSize || 2;
				margin = typeof margin == "undefined" ? cellSize * 4 : margin;
				let qrHtml = "";
				qrHtml += "<table style=\"";
				qrHtml += " border-width: 0px; border-style: none;";
				qrHtml += " border-collapse: collapse;";
				qrHtml += " padding: 0px; margin: " + margin + "px;";
				qrHtml += "\">";
				qrHtml += "<tbody>";
				for (let r = 0; r < _this.getModuleCount(); r += 1) {
					qrHtml += "<tr>";
					for (let c = 0; c < _this.getModuleCount(); c += 1) {
						qrHtml += "<td style=\"";
						qrHtml += " border-width: 0px; border-style: none;";
						qrHtml += " border-collapse: collapse;";
						qrHtml += " padding: 0px; margin: 0px;";
						qrHtml += " width: " + cellSize + "px;";
						qrHtml += " height: " + cellSize + "px;";
						qrHtml += " background-color: ";
						qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
						qrHtml += ";";
						qrHtml += "\"/>";
					}
					qrHtml += "</tr>";
				}
				qrHtml += "</tbody>";
				qrHtml += "</table>";
				return qrHtml;
			};
			_this.createSvgTag = function(cellSize, margin, alt, title) {
				let opts = {};
				if (typeof arguments[0] == "object") {
					opts = arguments[0];
					cellSize = opts.cellSize;
					margin = opts.margin;
					alt = opts.alt;
					title = opts.title;
				}
				cellSize = cellSize || 2;
				margin = typeof margin == "undefined" ? cellSize * 4 : margin;
				alt = typeof alt === "string" ? { text: alt } : alt || {};
				alt.text = alt.text || null;
				alt.id = alt.text ? alt.id || "qrcode-description" : null;
				title = typeof title === "string" ? { text: title } : title || {};
				title.text = title.text || null;
				title.id = title.text ? title.id || "qrcode-title" : null;
				const size = _this.getModuleCount() * cellSize + margin * 2;
				let c, mc, r, mr, qrSvg = "", rect;
				rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
				qrSvg += "<svg version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\"";
				qrSvg += !opts.scalable ? " width=\"" + size + "px\" height=\"" + size + "px\"" : "";
				qrSvg += " viewBox=\"0 0 " + size + " " + size + "\" ";
				qrSvg += " preserveAspectRatio=\"xMinYMin meet\"";
				qrSvg += title.text || alt.text ? " role=\"img\" aria-labelledby=\"" + escapeXml([title.id, alt.id].join(" ").trim()) + "\"" : "";
				qrSvg += ">";
				qrSvg += title.text ? "<title id=\"" + escapeXml(title.id) + "\">" + escapeXml(title.text) + "</title>" : "";
				qrSvg += alt.text ? "<description id=\"" + escapeXml(alt.id) + "\">" + escapeXml(alt.text) + "</description>" : "";
				qrSvg += "<rect width=\"100%\" height=\"100%\" fill=\"white\" cx=\"0\" cy=\"0\"/>";
				qrSvg += "<path d=\"";
				for (r = 0; r < _this.getModuleCount(); r += 1) {
					mr = r * cellSize + margin;
					for (c = 0; c < _this.getModuleCount(); c += 1) if (_this.isDark(r, c)) {
						mc = c * cellSize + margin;
						qrSvg += "M" + mc + "," + mr + rect;
					}
				}
				qrSvg += "\" stroke=\"transparent\" fill=\"black\"/>";
				qrSvg += "</svg>";
				return qrSvg;
			};
			_this.createDataURL = function(cellSize, margin) {
				cellSize = cellSize || 2;
				margin = typeof margin == "undefined" ? cellSize * 4 : margin;
				const size = _this.getModuleCount() * cellSize + margin * 2;
				const min = margin;
				const max = size - margin;
				return createDataURL(size, size, function(x, y) {
					if (min <= x && x < max && min <= y && y < max) {
						const c = Math.floor((x - min) / cellSize);
						const r = Math.floor((y - min) / cellSize);
						return _this.isDark(r, c) ? 0 : 1;
					} else return 1;
				});
			};
			_this.createImgTag = function(cellSize, margin, alt) {
				cellSize = cellSize || 2;
				margin = typeof margin == "undefined" ? cellSize * 4 : margin;
				const size = _this.getModuleCount() * cellSize + margin * 2;
				let img = "";
				img += "<img";
				img += " src=\"";
				img += _this.createDataURL(cellSize, margin);
				img += "\"";
				img += " width=\"";
				img += size;
				img += "\"";
				img += " height=\"";
				img += size;
				img += "\"";
				if (alt) {
					img += " alt=\"";
					img += escapeXml(alt);
					img += "\"";
				}
				img += "/>";
				return img;
			};
			const escapeXml = function(s) {
				let escaped = "";
				for (let i = 0; i < s.length; i += 1) {
					const c = s.charAt(i);
					switch (c) {
						case "<":
							escaped += "&lt;";
							break;
						case ">":
							escaped += "&gt;";
							break;
						case "&":
							escaped += "&amp;";
							break;
						case "\"":
							escaped += "&quot;";
							break;
						default: escaped += c;
					}
				}
				return escaped;
			};
			const _createHalfASCII = function(margin) {
				const cellSize = 1;
				margin = typeof margin == "undefined" ? 2 : margin;
				const size = _this.getModuleCount() * cellSize + margin * 2;
				const min = margin;
				const max = size - margin;
				let y, x, r1, r2, p;
				const blocks = {
					"██": "█",
					"█ ": "▀",
					" █": "▄",
					"  ": " "
				};
				const blocksLastLineNoMargin = {
					"██": "▀",
					"█ ": "▀",
					" █": " ",
					"  ": " "
				};
				let ascii = "";
				for (y = 0; y < size; y += 2) {
					r1 = Math.floor((y - min) / cellSize);
					r2 = Math.floor((y + 1 - min) / cellSize);
					for (x = 0; x < size; x += 1) {
						p = "█";
						if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) p = " ";
						if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) p += " ";
						else p += "█";
						ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
					}
					ascii += "\n";
				}
				if (size % 2 && margin > 0) return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("▀");
				return ascii.substring(0, ascii.length - 1);
			};
			_this.createASCII = function(cellSize, margin) {
				cellSize = cellSize || 1;
				if (cellSize < 2) return _createHalfASCII(margin);
				cellSize -= 1;
				margin = typeof margin == "undefined" ? cellSize * 2 : margin;
				const size = _this.getModuleCount() * cellSize + margin * 2;
				const min = margin;
				const max = size - margin;
				let y, x, r, p;
				const white = Array(cellSize + 1).join("██");
				const black = Array(cellSize + 1).join("  ");
				let ascii = "";
				let line = "";
				for (y = 0; y < size; y += 1) {
					r = Math.floor((y - min) / cellSize);
					line = "";
					for (x = 0; x < size; x += 1) {
						p = 1;
						if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) p = 0;
						line += p ? white : black;
					}
					for (r = 0; r < cellSize; r += 1) ascii += line + "\n";
				}
				return ascii.substring(0, ascii.length - 1);
			};
			_this.renderTo2dContext = function(context, cellSize) {
				cellSize = cellSize || 2;
				const length = _this.getModuleCount();
				for (let row = 0; row < length; row++) for (let col = 0; col < length; col++) {
					context.fillStyle = _this.isDark(row, col) ? "black" : "white";
					context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
				}
			};
			return _this;
		};
		qrcode.stringToBytes = function(s) {
			const bytes = [];
			for (let i = 0; i < s.length; i += 1) {
				const c = s.charCodeAt(i);
				bytes.push(c & 255);
			}
			return bytes;
		};
		/**
		* @param unicodeData base64 string of byte array.
		* [16bit Unicode],[16bit Bytes], ...
		* @param numChars
		*/
		qrcode.createStringToBytes = function(unicodeData, numChars) {
			const unicodeMap = function() {
				const bin = base64DecodeInputStream(unicodeData);
				const read = function() {
					const b = bin.read();
					if (b == -1) throw "eof";
					return b;
				};
				let count = 0;
				const unicodeMap = {};
				while (true) {
					const b0 = bin.read();
					if (b0 == -1) break;
					const b1 = read();
					const b2 = read();
					const b3 = read();
					const k = String.fromCharCode(b0 << 8 | b1);
					unicodeMap[k] = b2 << 8 | b3;
					count += 1;
				}
				if (count != numChars) throw count + " != " + numChars;
				return unicodeMap;
			}();
			const unknownChar = "?".charCodeAt(0);
			return function(s) {
				const bytes = [];
				for (let i = 0; i < s.length; i += 1) {
					const c = s.charCodeAt(i);
					if (c < 128) bytes.push(c);
					else {
						const b = unicodeMap[s.charAt(i)];
						if (typeof b == "number") {
							if ((b & 255) == b) bytes.push(b);
							else {
								bytes.push(b >>> 8);
								bytes.push(b & 255);
							}
						} else bytes.push(unknownChar);
					}
				}
				return bytes;
			};
		};
		QRMode = {
			MODE_NUMBER: 1,
			MODE_ALPHA_NUM: 2,
			MODE_8BIT_BYTE: 4,
			MODE_KANJI: 8
		};
		QRErrorCorrectionLevel = {
			L: 1,
			M: 0,
			Q: 3,
			H: 2
		};
		QRMaskPattern = {
			PATTERN000: 0,
			PATTERN001: 1,
			PATTERN010: 2,
			PATTERN011: 3,
			PATTERN100: 4,
			PATTERN101: 5,
			PATTERN110: 6,
			PATTERN111: 7
		};
		QRUtil = function() {
			const PATTERN_POSITION_TABLE = [
				[],
				[6, 18],
				[6, 22],
				[6, 26],
				[6, 30],
				[6, 34],
				[
					6,
					22,
					38
				],
				[
					6,
					24,
					42
				],
				[
					6,
					26,
					46
				],
				[
					6,
					28,
					50
				],
				[
					6,
					30,
					54
				],
				[
					6,
					32,
					58
				],
				[
					6,
					34,
					62
				],
				[
					6,
					26,
					46,
					66
				],
				[
					6,
					26,
					48,
					70
				],
				[
					6,
					26,
					50,
					74
				],
				[
					6,
					30,
					54,
					78
				],
				[
					6,
					30,
					56,
					82
				],
				[
					6,
					30,
					58,
					86
				],
				[
					6,
					34,
					62,
					90
				],
				[
					6,
					28,
					50,
					72,
					94
				],
				[
					6,
					26,
					50,
					74,
					98
				],
				[
					6,
					30,
					54,
					78,
					102
				],
				[
					6,
					28,
					54,
					80,
					106
				],
				[
					6,
					32,
					58,
					84,
					110
				],
				[
					6,
					30,
					58,
					86,
					114
				],
				[
					6,
					34,
					62,
					90,
					118
				],
				[
					6,
					26,
					50,
					74,
					98,
					122
				],
				[
					6,
					30,
					54,
					78,
					102,
					126
				],
				[
					6,
					26,
					52,
					78,
					104,
					130
				],
				[
					6,
					30,
					56,
					82,
					108,
					134
				],
				[
					6,
					34,
					60,
					86,
					112,
					138
				],
				[
					6,
					30,
					58,
					86,
					114,
					142
				],
				[
					6,
					34,
					62,
					90,
					118,
					146
				],
				[
					6,
					30,
					54,
					78,
					102,
					126,
					150
				],
				[
					6,
					24,
					50,
					76,
					102,
					128,
					154
				],
				[
					6,
					28,
					54,
					80,
					106,
					132,
					158
				],
				[
					6,
					32,
					58,
					84,
					110,
					136,
					162
				],
				[
					6,
					26,
					54,
					82,
					110,
					138,
					166
				],
				[
					6,
					30,
					58,
					86,
					114,
					142,
					170
				]
			];
			const G15 = 1335;
			const G18 = 7973;
			const G15_MASK = 21522;
			const _this = {};
			const getBCHDigit = function(data) {
				let digit = 0;
				while (data != 0) {
					digit += 1;
					data >>>= 1;
				}
				return digit;
			};
			_this.getBCHTypeInfo = function(data) {
				let d = data << 10;
				while (getBCHDigit(d) - getBCHDigit(G15) >= 0) d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
				return (data << 10 | d) ^ G15_MASK;
			};
			_this.getBCHTypeNumber = function(data) {
				let d = data << 12;
				while (getBCHDigit(d) - getBCHDigit(G18) >= 0) d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
				return data << 12 | d;
			};
			_this.getPatternPosition = function(typeNumber) {
				return PATTERN_POSITION_TABLE[typeNumber - 1];
			};
			_this.getMaskFunction = function(maskPattern) {
				switch (maskPattern) {
					case QRMaskPattern.PATTERN000: return function(i, j) {
						return (i + j) % 2 == 0;
					};
					case QRMaskPattern.PATTERN001: return function(i, j) {
						return i % 2 == 0;
					};
					case QRMaskPattern.PATTERN010: return function(i, j) {
						return j % 3 == 0;
					};
					case QRMaskPattern.PATTERN011: return function(i, j) {
						return (i + j) % 3 == 0;
					};
					case QRMaskPattern.PATTERN100: return function(i, j) {
						return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
					};
					case QRMaskPattern.PATTERN101: return function(i, j) {
						return i * j % 2 + i * j % 3 == 0;
					};
					case QRMaskPattern.PATTERN110: return function(i, j) {
						return (i * j % 2 + i * j % 3) % 2 == 0;
					};
					case QRMaskPattern.PATTERN111: return function(i, j) {
						return (i * j % 3 + (i + j) % 2) % 2 == 0;
					};
					default: throw "bad maskPattern:" + maskPattern;
				}
			};
			_this.getErrorCorrectPolynomial = function(errorCorrectLength) {
				let a = qrPolynomial([1], 0);
				for (let i = 0; i < errorCorrectLength; i += 1) a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
				return a;
			};
			_this.getLengthInBits = function(mode, type) {
				if (1 <= type && type < 10) switch (mode) {
					case QRMode.MODE_NUMBER: return 10;
					case QRMode.MODE_ALPHA_NUM: return 9;
					case QRMode.MODE_8BIT_BYTE: return 8;
					case QRMode.MODE_KANJI: return 8;
					default: throw "mode:" + mode;
				}
				else if (type < 27) switch (mode) {
					case QRMode.MODE_NUMBER: return 12;
					case QRMode.MODE_ALPHA_NUM: return 11;
					case QRMode.MODE_8BIT_BYTE: return 16;
					case QRMode.MODE_KANJI: return 10;
					default: throw "mode:" + mode;
				}
				else if (type < 41) switch (mode) {
					case QRMode.MODE_NUMBER: return 14;
					case QRMode.MODE_ALPHA_NUM: return 13;
					case QRMode.MODE_8BIT_BYTE: return 16;
					case QRMode.MODE_KANJI: return 12;
					default: throw "mode:" + mode;
				}
				else throw "type:" + type;
			};
			_this.getLostPoint = function(qrcode) {
				const moduleCount = qrcode.getModuleCount();
				let lostPoint = 0;
				for (let row = 0; row < moduleCount; row += 1) for (let col = 0; col < moduleCount; col += 1) {
					let sameCount = 0;
					const dark = qrcode.isDark(row, col);
					for (let r = -1; r <= 1; r += 1) {
						if (row + r < 0 || moduleCount <= row + r) continue;
						for (let c = -1; c <= 1; c += 1) {
							if (col + c < 0 || moduleCount <= col + c) continue;
							if (r == 0 && c == 0) continue;
							if (dark == qrcode.isDark(row + r, col + c)) sameCount += 1;
						}
					}
					if (sameCount > 5) lostPoint += 3 + sameCount - 5;
				}
				for (let row = 0; row < moduleCount - 1; row += 1) for (let col = 0; col < moduleCount - 1; col += 1) {
					let count = 0;
					if (qrcode.isDark(row, col)) count += 1;
					if (qrcode.isDark(row + 1, col)) count += 1;
					if (qrcode.isDark(row, col + 1)) count += 1;
					if (qrcode.isDark(row + 1, col + 1)) count += 1;
					if (count == 0 || count == 4) lostPoint += 3;
				}
				for (let row = 0; row < moduleCount; row += 1) for (let col = 0; col < moduleCount - 6; col += 1) if (qrcode.isDark(row, col) && !qrcode.isDark(row, col + 1) && qrcode.isDark(row, col + 2) && qrcode.isDark(row, col + 3) && qrcode.isDark(row, col + 4) && !qrcode.isDark(row, col + 5) && qrcode.isDark(row, col + 6)) lostPoint += 40;
				for (let col = 0; col < moduleCount; col += 1) for (let row = 0; row < moduleCount - 6; row += 1) if (qrcode.isDark(row, col) && !qrcode.isDark(row + 1, col) && qrcode.isDark(row + 2, col) && qrcode.isDark(row + 3, col) && qrcode.isDark(row + 4, col) && !qrcode.isDark(row + 5, col) && qrcode.isDark(row + 6, col)) lostPoint += 40;
				let darkCount = 0;
				for (let col = 0; col < moduleCount; col += 1) for (let row = 0; row < moduleCount; row += 1) if (qrcode.isDark(row, col)) darkCount += 1;
				const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
				lostPoint += ratio * 10;
				return lostPoint;
			};
			return _this;
		}();
		QRMath = function() {
			const EXP_TABLE = new Array(256);
			const LOG_TABLE = new Array(256);
			for (let i = 0; i < 8; i += 1) EXP_TABLE[i] = 1 << i;
			for (let i = 8; i < 256; i += 1) EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
			for (let i = 0; i < 255; i += 1) LOG_TABLE[EXP_TABLE[i]] = i;
			const _this = {};
			_this.glog = function(n) {
				if (n < 1) throw "glog(" + n + ")";
				return LOG_TABLE[n];
			};
			_this.gexp = function(n) {
				while (n < 0) n += 255;
				while (n >= 256) n -= 255;
				return EXP_TABLE[n];
			};
			return _this;
		}();
		qrPolynomial = function(num, shift) {
			if (typeof num.length == "undefined") throw num.length + "/" + shift;
			const _num = function() {
				let offset = 0;
				while (offset < num.length && num[offset] == 0) offset += 1;
				const _num = new Array(num.length - offset + shift);
				for (let i = 0; i < num.length - offset; i += 1) _num[i] = num[i + offset];
				return _num;
			}();
			const _this = {};
			_this.getAt = function(index) {
				return _num[index];
			};
			_this.getLength = function() {
				return _num.length;
			};
			_this.multiply = function(e) {
				const num = new Array(_this.getLength() + e.getLength() - 1);
				for (let i = 0; i < _this.getLength(); i += 1) for (let j = 0; j < e.getLength(); j += 1) num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
				return qrPolynomial(num, 0);
			};
			_this.mod = function(e) {
				if (_this.getLength() - e.getLength() < 0) return _this;
				const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
				const num = new Array(_this.getLength());
				for (let i = 0; i < _this.getLength(); i += 1) num[i] = _this.getAt(i);
				for (let i = 0; i < e.getLength(); i += 1) num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
				return qrPolynomial(num, 0).mod(e);
			};
			return _this;
		};
		QRRSBlock = function() {
			const RS_BLOCK_TABLE = [
				[
					1,
					26,
					19
				],
				[
					1,
					26,
					16
				],
				[
					1,
					26,
					13
				],
				[
					1,
					26,
					9
				],
				[
					1,
					44,
					34
				],
				[
					1,
					44,
					28
				],
				[
					1,
					44,
					22
				],
				[
					1,
					44,
					16
				],
				[
					1,
					70,
					55
				],
				[
					1,
					70,
					44
				],
				[
					2,
					35,
					17
				],
				[
					2,
					35,
					13
				],
				[
					1,
					100,
					80
				],
				[
					2,
					50,
					32
				],
				[
					2,
					50,
					24
				],
				[
					4,
					25,
					9
				],
				[
					1,
					134,
					108
				],
				[
					2,
					67,
					43
				],
				[
					2,
					33,
					15,
					2,
					34,
					16
				],
				[
					2,
					33,
					11,
					2,
					34,
					12
				],
				[
					2,
					86,
					68
				],
				[
					4,
					43,
					27
				],
				[
					4,
					43,
					19
				],
				[
					4,
					43,
					15
				],
				[
					2,
					98,
					78
				],
				[
					4,
					49,
					31
				],
				[
					2,
					32,
					14,
					4,
					33,
					15
				],
				[
					4,
					39,
					13,
					1,
					40,
					14
				],
				[
					2,
					121,
					97
				],
				[
					2,
					60,
					38,
					2,
					61,
					39
				],
				[
					4,
					40,
					18,
					2,
					41,
					19
				],
				[
					4,
					40,
					14,
					2,
					41,
					15
				],
				[
					2,
					146,
					116
				],
				[
					3,
					58,
					36,
					2,
					59,
					37
				],
				[
					4,
					36,
					16,
					4,
					37,
					17
				],
				[
					4,
					36,
					12,
					4,
					37,
					13
				],
				[
					2,
					86,
					68,
					2,
					87,
					69
				],
				[
					4,
					69,
					43,
					1,
					70,
					44
				],
				[
					6,
					43,
					19,
					2,
					44,
					20
				],
				[
					6,
					43,
					15,
					2,
					44,
					16
				],
				[
					4,
					101,
					81
				],
				[
					1,
					80,
					50,
					4,
					81,
					51
				],
				[
					4,
					50,
					22,
					4,
					51,
					23
				],
				[
					3,
					36,
					12,
					8,
					37,
					13
				],
				[
					2,
					116,
					92,
					2,
					117,
					93
				],
				[
					6,
					58,
					36,
					2,
					59,
					37
				],
				[
					4,
					46,
					20,
					6,
					47,
					21
				],
				[
					7,
					42,
					14,
					4,
					43,
					15
				],
				[
					4,
					133,
					107
				],
				[
					8,
					59,
					37,
					1,
					60,
					38
				],
				[
					8,
					44,
					20,
					4,
					45,
					21
				],
				[
					12,
					33,
					11,
					4,
					34,
					12
				],
				[
					3,
					145,
					115,
					1,
					146,
					116
				],
				[
					4,
					64,
					40,
					5,
					65,
					41
				],
				[
					11,
					36,
					16,
					5,
					37,
					17
				],
				[
					11,
					36,
					12,
					5,
					37,
					13
				],
				[
					5,
					109,
					87,
					1,
					110,
					88
				],
				[
					5,
					65,
					41,
					5,
					66,
					42
				],
				[
					5,
					54,
					24,
					7,
					55,
					25
				],
				[
					11,
					36,
					12,
					7,
					37,
					13
				],
				[
					5,
					122,
					98,
					1,
					123,
					99
				],
				[
					7,
					73,
					45,
					3,
					74,
					46
				],
				[
					15,
					43,
					19,
					2,
					44,
					20
				],
				[
					3,
					45,
					15,
					13,
					46,
					16
				],
				[
					1,
					135,
					107,
					5,
					136,
					108
				],
				[
					10,
					74,
					46,
					1,
					75,
					47
				],
				[
					1,
					50,
					22,
					15,
					51,
					23
				],
				[
					2,
					42,
					14,
					17,
					43,
					15
				],
				[
					5,
					150,
					120,
					1,
					151,
					121
				],
				[
					9,
					69,
					43,
					4,
					70,
					44
				],
				[
					17,
					50,
					22,
					1,
					51,
					23
				],
				[
					2,
					42,
					14,
					19,
					43,
					15
				],
				[
					3,
					141,
					113,
					4,
					142,
					114
				],
				[
					3,
					70,
					44,
					11,
					71,
					45
				],
				[
					17,
					47,
					21,
					4,
					48,
					22
				],
				[
					9,
					39,
					13,
					16,
					40,
					14
				],
				[
					3,
					135,
					107,
					5,
					136,
					108
				],
				[
					3,
					67,
					41,
					13,
					68,
					42
				],
				[
					15,
					54,
					24,
					5,
					55,
					25
				],
				[
					15,
					43,
					15,
					10,
					44,
					16
				],
				[
					4,
					144,
					116,
					4,
					145,
					117
				],
				[
					17,
					68,
					42
				],
				[
					17,
					50,
					22,
					6,
					51,
					23
				],
				[
					19,
					46,
					16,
					6,
					47,
					17
				],
				[
					2,
					139,
					111,
					7,
					140,
					112
				],
				[
					17,
					74,
					46
				],
				[
					7,
					54,
					24,
					16,
					55,
					25
				],
				[
					34,
					37,
					13
				],
				[
					4,
					151,
					121,
					5,
					152,
					122
				],
				[
					4,
					75,
					47,
					14,
					76,
					48
				],
				[
					11,
					54,
					24,
					14,
					55,
					25
				],
				[
					16,
					45,
					15,
					14,
					46,
					16
				],
				[
					6,
					147,
					117,
					4,
					148,
					118
				],
				[
					6,
					73,
					45,
					14,
					74,
					46
				],
				[
					11,
					54,
					24,
					16,
					55,
					25
				],
				[
					30,
					46,
					16,
					2,
					47,
					17
				],
				[
					8,
					132,
					106,
					4,
					133,
					107
				],
				[
					8,
					75,
					47,
					13,
					76,
					48
				],
				[
					7,
					54,
					24,
					22,
					55,
					25
				],
				[
					22,
					45,
					15,
					13,
					46,
					16
				],
				[
					10,
					142,
					114,
					2,
					143,
					115
				],
				[
					19,
					74,
					46,
					4,
					75,
					47
				],
				[
					28,
					50,
					22,
					6,
					51,
					23
				],
				[
					33,
					46,
					16,
					4,
					47,
					17
				],
				[
					8,
					152,
					122,
					4,
					153,
					123
				],
				[
					22,
					73,
					45,
					3,
					74,
					46
				],
				[
					8,
					53,
					23,
					26,
					54,
					24
				],
				[
					12,
					45,
					15,
					28,
					46,
					16
				],
				[
					3,
					147,
					117,
					10,
					148,
					118
				],
				[
					3,
					73,
					45,
					23,
					74,
					46
				],
				[
					4,
					54,
					24,
					31,
					55,
					25
				],
				[
					11,
					45,
					15,
					31,
					46,
					16
				],
				[
					7,
					146,
					116,
					7,
					147,
					117
				],
				[
					21,
					73,
					45,
					7,
					74,
					46
				],
				[
					1,
					53,
					23,
					37,
					54,
					24
				],
				[
					19,
					45,
					15,
					26,
					46,
					16
				],
				[
					5,
					145,
					115,
					10,
					146,
					116
				],
				[
					19,
					75,
					47,
					10,
					76,
					48
				],
				[
					15,
					54,
					24,
					25,
					55,
					25
				],
				[
					23,
					45,
					15,
					25,
					46,
					16
				],
				[
					13,
					145,
					115,
					3,
					146,
					116
				],
				[
					2,
					74,
					46,
					29,
					75,
					47
				],
				[
					42,
					54,
					24,
					1,
					55,
					25
				],
				[
					23,
					45,
					15,
					28,
					46,
					16
				],
				[
					17,
					145,
					115
				],
				[
					10,
					74,
					46,
					23,
					75,
					47
				],
				[
					10,
					54,
					24,
					35,
					55,
					25
				],
				[
					19,
					45,
					15,
					35,
					46,
					16
				],
				[
					17,
					145,
					115,
					1,
					146,
					116
				],
				[
					14,
					74,
					46,
					21,
					75,
					47
				],
				[
					29,
					54,
					24,
					19,
					55,
					25
				],
				[
					11,
					45,
					15,
					46,
					46,
					16
				],
				[
					13,
					145,
					115,
					6,
					146,
					116
				],
				[
					14,
					74,
					46,
					23,
					75,
					47
				],
				[
					44,
					54,
					24,
					7,
					55,
					25
				],
				[
					59,
					46,
					16,
					1,
					47,
					17
				],
				[
					12,
					151,
					121,
					7,
					152,
					122
				],
				[
					12,
					75,
					47,
					26,
					76,
					48
				],
				[
					39,
					54,
					24,
					14,
					55,
					25
				],
				[
					22,
					45,
					15,
					41,
					46,
					16
				],
				[
					6,
					151,
					121,
					14,
					152,
					122
				],
				[
					6,
					75,
					47,
					34,
					76,
					48
				],
				[
					46,
					54,
					24,
					10,
					55,
					25
				],
				[
					2,
					45,
					15,
					64,
					46,
					16
				],
				[
					17,
					152,
					122,
					4,
					153,
					123
				],
				[
					29,
					74,
					46,
					14,
					75,
					47
				],
				[
					49,
					54,
					24,
					10,
					55,
					25
				],
				[
					24,
					45,
					15,
					46,
					46,
					16
				],
				[
					4,
					152,
					122,
					18,
					153,
					123
				],
				[
					13,
					74,
					46,
					32,
					75,
					47
				],
				[
					48,
					54,
					24,
					14,
					55,
					25
				],
				[
					42,
					45,
					15,
					32,
					46,
					16
				],
				[
					20,
					147,
					117,
					4,
					148,
					118
				],
				[
					40,
					75,
					47,
					7,
					76,
					48
				],
				[
					43,
					54,
					24,
					22,
					55,
					25
				],
				[
					10,
					45,
					15,
					67,
					46,
					16
				],
				[
					19,
					148,
					118,
					6,
					149,
					119
				],
				[
					18,
					75,
					47,
					31,
					76,
					48
				],
				[
					34,
					54,
					24,
					34,
					55,
					25
				],
				[
					20,
					45,
					15,
					61,
					46,
					16
				]
			];
			const qrRSBlock = function(totalCount, dataCount) {
				const _this = {};
				_this.totalCount = totalCount;
				_this.dataCount = dataCount;
				return _this;
			};
			const _this = {};
			const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
				switch (errorCorrectionLevel) {
					case QRErrorCorrectionLevel.L: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
					case QRErrorCorrectionLevel.M: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
					case QRErrorCorrectionLevel.Q: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
					case QRErrorCorrectionLevel.H: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
					default: return;
				}
			};
			_this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
				const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
				if (typeof rsBlock == "undefined") throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
				const length = rsBlock.length / 3;
				const list = [];
				for (let i = 0; i < length; i += 1) {
					const count = rsBlock[i * 3 + 0];
					const totalCount = rsBlock[i * 3 + 1];
					const dataCount = rsBlock[i * 3 + 2];
					for (let j = 0; j < count; j += 1) list.push(qrRSBlock(totalCount, dataCount));
				}
				return list;
			};
			return _this;
		}();
		qrBitBuffer = function() {
			const _buffer = [];
			let _length = 0;
			const _this = {};
			_this.getBuffer = function() {
				return _buffer;
			};
			_this.getAt = function(index) {
				const bufIndex = Math.floor(index / 8);
				return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
			};
			_this.put = function(num, length) {
				for (let i = 0; i < length; i += 1) _this.putBit((num >>> length - i - 1 & 1) == 1);
			};
			_this.getLengthInBits = function() {
				return _length;
			};
			_this.putBit = function(bit) {
				const bufIndex = Math.floor(_length / 8);
				if (_buffer.length <= bufIndex) _buffer.push(0);
				if (bit) _buffer[bufIndex] |= 128 >>> _length % 8;
				_length += 1;
			};
			return _this;
		};
		qrNumber = function(data) {
			const _mode = QRMode.MODE_NUMBER;
			const _data = data;
			const _this = {};
			_this.getMode = function() {
				return _mode;
			};
			_this.getLength = function(buffer) {
				return _data.length;
			};
			_this.write = function(buffer) {
				const data = _data;
				let i = 0;
				while (i + 2 < data.length) {
					buffer.put(strToNum(data.substring(i, i + 3)), 10);
					i += 3;
				}
				if (i < data.length) {
					if (data.length - i == 1) buffer.put(strToNum(data.substring(i, i + 1)), 4);
					else if (data.length - i == 2) buffer.put(strToNum(data.substring(i, i + 2)), 7);
				}
			};
			const strToNum = function(s) {
				let num = 0;
				for (let i = 0; i < s.length; i += 1) num = num * 10 + chatToNum(s.charAt(i));
				return num;
			};
			const chatToNum = function(c) {
				if ("0" <= c && c <= "9") return c.charCodeAt(0) - "0".charCodeAt(0);
				throw "illegal char :" + c;
			};
			return _this;
		};
		qrAlphaNum = function(data) {
			const _mode = QRMode.MODE_ALPHA_NUM;
			const _data = data;
			const _this = {};
			_this.getMode = function() {
				return _mode;
			};
			_this.getLength = function(buffer) {
				return _data.length;
			};
			_this.write = function(buffer) {
				const s = _data;
				let i = 0;
				while (i + 1 < s.length) {
					buffer.put(getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)), 11);
					i += 2;
				}
				if (i < s.length) buffer.put(getCode(s.charAt(i)), 6);
			};
			const getCode = function(c) {
				if ("0" <= c && c <= "9") return c.charCodeAt(0) - "0".charCodeAt(0);
				else if ("A" <= c && c <= "Z") return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
				else switch (c) {
					case " ": return 36;
					case "$": return 37;
					case "%": return 38;
					case "*": return 39;
					case "+": return 40;
					case "-": return 41;
					case ".": return 42;
					case "/": return 43;
					case ":": return 44;
					default: throw "illegal char :" + c;
				}
			};
			return _this;
		};
		qr8BitByte = function(data) {
			const _mode = QRMode.MODE_8BIT_BYTE;
			const _bytes = qrcode.stringToBytes(data);
			const _this = {};
			_this.getMode = function() {
				return _mode;
			};
			_this.getLength = function(buffer) {
				return _bytes.length;
			};
			_this.write = function(buffer) {
				for (let i = 0; i < _bytes.length; i += 1) buffer.put(_bytes[i], 8);
			};
			return _this;
		};
		qrKanji = function(data) {
			const _mode = QRMode.MODE_KANJI;
			const stringToBytes = qrcode.stringToBytes;
			(function(c, code) {
				const test = stringToBytes(c);
				if (test.length != 2 || (test[0] << 8 | test[1]) != code) throw "sjis not supported.";
			})("友", 38726);
			const _bytes = stringToBytes(data);
			const _this = {};
			_this.getMode = function() {
				return _mode;
			};
			_this.getLength = function(buffer) {
				return ~~(_bytes.length / 2);
			};
			_this.write = function(buffer) {
				const data = _bytes;
				let i = 0;
				while (i + 1 < data.length) {
					let c = (255 & data[i]) << 8 | 255 & data[i + 1];
					if (33088 <= c && c <= 40956) c -= 33088;
					else if (57408 <= c && c <= 60351) c -= 49472;
					else throw "illegal char at " + (i + 1) + "/" + c;
					c = (c >>> 8 & 255) * 192 + (c & 255);
					buffer.put(c, 13);
					i += 2;
				}
				if (i < data.length) throw "illegal char at " + (i + 1);
			};
			return _this;
		};
		byteArrayOutputStream = function() {
			const _bytes = [];
			const _this = {};
			_this.writeByte = function(b) {
				_bytes.push(b & 255);
			};
			_this.writeShort = function(i) {
				_this.writeByte(i);
				_this.writeByte(i >>> 8);
			};
			_this.writeBytes = function(b, off, len) {
				off = off || 0;
				len = len || b.length;
				for (let i = 0; i < len; i += 1) _this.writeByte(b[i + off]);
			};
			_this.writeString = function(s) {
				for (let i = 0; i < s.length; i += 1) _this.writeByte(s.charCodeAt(i));
			};
			_this.toByteArray = function() {
				return _bytes;
			};
			_this.toString = function() {
				let s = "";
				s += "[";
				for (let i = 0; i < _bytes.length; i += 1) {
					if (i > 0) s += ",";
					s += _bytes[i];
				}
				s += "]";
				return s;
			};
			return _this;
		};
		base64EncodeOutputStream = function() {
			let _buffer = 0;
			let _buflen = 0;
			let _length = 0;
			let _base64 = "";
			const _this = {};
			const writeEncoded = function(b) {
				_base64 += String.fromCharCode(encode(b & 63));
			};
			const encode = function(n) {
				if (n < 0) throw "n:" + n;
				else if (n < 26) return 65 + n;
				else if (n < 52) return 97 + (n - 26);
				else if (n < 62) return 48 + (n - 52);
				else if (n == 62) return 43;
				else if (n == 63) return 47;
				else throw "n:" + n;
			};
			_this.writeByte = function(n) {
				_buffer = _buffer << 8 | n & 255;
				_buflen += 8;
				_length += 1;
				while (_buflen >= 6) {
					writeEncoded(_buffer >>> _buflen - 6);
					_buflen -= 6;
				}
			};
			_this.flush = function() {
				if (_buflen > 0) {
					writeEncoded(_buffer << 6 - _buflen);
					_buffer = 0;
					_buflen = 0;
				}
				if (_length % 3 != 0) {
					const padlen = 3 - _length % 3;
					for (let i = 0; i < padlen; i += 1) _base64 += "=";
				}
			};
			_this.toString = function() {
				return _base64;
			};
			return _this;
		};
		base64DecodeInputStream = function(str) {
			const _str = str;
			let _pos = 0;
			let _buffer = 0;
			let _buflen = 0;
			const _this = {};
			_this.read = function() {
				while (_buflen < 8) {
					if (_pos >= _str.length) {
						if (_buflen == 0) return -1;
						throw "unexpected end of file./" + _buflen;
					}
					const c = _str.charAt(_pos);
					_pos += 1;
					if (c == "=") {
						_buflen = 0;
						return -1;
					} else if (c.match(/^\s$/)) continue;
					_buffer = _buffer << 6 | decode(c.charCodeAt(0));
					_buflen += 6;
				}
				const n = _buffer >>> _buflen - 8 & 255;
				_buflen -= 8;
				return n;
			};
			const decode = function(c) {
				if (65 <= c && c <= 90) return c - 65;
				else if (97 <= c && c <= 122) return c - 97 + 26;
				else if (48 <= c && c <= 57) return c - 48 + 52;
				else if (c == 43) return 62;
				else if (c == 47) return 63;
				else throw "c:" + c;
			};
			return _this;
		};
		gifImage = function(width, height) {
			const _width = width;
			const _height = height;
			const _data = new Array(width * height);
			const _this = {};
			_this.setPixel = function(x, y, pixel) {
				_data[y * _width + x] = pixel;
			};
			_this.write = function(out) {
				out.writeString("GIF87a");
				out.writeShort(_width);
				out.writeShort(_height);
				out.writeByte(128);
				out.writeByte(0);
				out.writeByte(0);
				out.writeByte(0);
				out.writeByte(0);
				out.writeByte(0);
				out.writeByte(255);
				out.writeByte(255);
				out.writeByte(255);
				out.writeString(",");
				out.writeShort(0);
				out.writeShort(0);
				out.writeShort(_width);
				out.writeShort(_height);
				out.writeByte(0);
				const lzwMinCodeSize = 2;
				const raster = getLZWRaster(lzwMinCodeSize);
				out.writeByte(lzwMinCodeSize);
				let offset = 0;
				while (raster.length - offset > 255) {
					out.writeByte(255);
					out.writeBytes(raster, offset, 255);
					offset += 255;
				}
				out.writeByte(raster.length - offset);
				out.writeBytes(raster, offset, raster.length - offset);
				out.writeByte(0);
				out.writeString(";");
			};
			const bitOutputStream = function(out) {
				const _out = out;
				let _bitLength = 0;
				let _bitBuffer = 0;
				const _this = {};
				_this.write = function(data, length) {
					if (data >>> length != 0) throw "length over";
					while (_bitLength + length >= 8) {
						_out.writeByte(255 & (data << _bitLength | _bitBuffer));
						length -= 8 - _bitLength;
						data >>>= 8 - _bitLength;
						_bitBuffer = 0;
						_bitLength = 0;
					}
					_bitBuffer = data << _bitLength | _bitBuffer;
					_bitLength = _bitLength + length;
				};
				_this.flush = function() {
					if (_bitLength > 0) _out.writeByte(_bitBuffer);
				};
				return _this;
			};
			const getLZWRaster = function(lzwMinCodeSize) {
				const clearCode = 1 << lzwMinCodeSize;
				const endCode = (1 << lzwMinCodeSize) + 1;
				let bitLength = lzwMinCodeSize + 1;
				const table = lzwTable();
				for (let i = 0; i < clearCode; i += 1) table.add(String.fromCharCode(i));
				table.add(String.fromCharCode(clearCode));
				table.add(String.fromCharCode(endCode));
				const byteOut = byteArrayOutputStream();
				const bitOut = bitOutputStream(byteOut);
				bitOut.write(clearCode, bitLength);
				let dataIndex = 0;
				let s = String.fromCharCode(_data[dataIndex]);
				dataIndex += 1;
				while (dataIndex < _data.length) {
					const c = String.fromCharCode(_data[dataIndex]);
					dataIndex += 1;
					if (table.contains(s + c)) s = s + c;
					else {
						bitOut.write(table.indexOf(s), bitLength);
						if (table.size() < 4095) {
							if (table.size() == 1 << bitLength) bitLength += 1;
							table.add(s + c);
						}
						s = c;
					}
				}
				bitOut.write(table.indexOf(s), bitLength);
				bitOut.write(endCode, bitLength);
				bitOut.flush();
				return byteOut.toByteArray();
			};
			const lzwTable = function() {
				const _map = {};
				let _size = 0;
				const _this = {};
				_this.add = function(key) {
					if (_this.contains(key)) throw "dup key:" + key;
					_map[key] = _size;
					_size += 1;
				};
				_this.size = function() {
					return _size;
				};
				_this.indexOf = function(key) {
					return _map[key];
				};
				_this.contains = function(key) {
					return typeof _map[key] != "undefined";
				};
				return _this;
			};
			return _this;
		};
		createDataURL = function(width, height, getPixel) {
			const gif = gifImage(width, height);
			for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) gif.setPixel(x, y, getPixel(x, y));
			const b = byteArrayOutputStream();
			gif.write(b);
			const base64 = base64EncodeOutputStream();
			const bytes = b.toByteArray();
			for (let i = 0; i < bytes.length; i += 1) base64.writeByte(bytes[i]);
			base64.flush();
			return "data:image/gif;base64," + base64;
		};
		stringToBytes = qrcode.stringToBytes;
	}));

// game/card.mjs
	var card_exports = /* @__PURE__ */ __exportAll({
		paintCard: () => paintCard,
		saveCard: () => saveCard
	});
	function paintCard(c, photo, link, day, mark) {
		const g = c.getContext("2d"), blue = "#090e29", cream = "#fff3ce", lime = "#dffc45";
		const text = (s, x, y, sz, col, width, font = "Grotesk", align = "center") => {
			g.font = sz + "px " + font;
			g.textAlign = align;
			g.fillStyle = col;
			g.fillText(s, x, y, width);
		};
		c.width = 1080;
		c.height = 1920;
		g.fillStyle = blue;
		g.fillRect(0, 0, 1080, 1920);
		const w = photo.width, h = photo.height, sw = h * 1.053;
		g.drawImage(photo, w - sw, 0, sw, h, 0, 0, 1080, 1026);
		let fade = g.createLinearGradient(0, 723, 0, 1026);
		fade.addColorStop(0, "rgba(9,14,41,0)");
		fade.addColorStop(1, blue);
		g.fillStyle = fade;
		g.fillRect(0, 720, 1080, 310);
		g.save();
		g.translate(535, 1083);
		g.rotate(-.081);
		text("GATUNO", 0, 15, 315, "#303684", 890, "Poster");
		text("GATUNO", 0, 0, 315, cream, 890, "Poster");
		text("O  R O U B O  D A  L U A", 0, 79, 58, lime, 815);
		g.restore();
		const dd = day ? day.slice(8) + "/" + day.slice(5, 7) : "";
		text(mark ? mark.alias.toUpperCase() + "   /   " + dd : dd ? "DESAFIO DIÁRIO   /   " + dd : "UM NOVO DESAFIO POR DIA", 540, 1285, 45, "#8feeff", 930);
		text(mark ? mark.steps + " PASSOS" : "PEIXE + LUA", 540, 1439, 163, cream, 946, "Poster");
		text(mark ? mark.perfect ? "Consegue a rota perfeita?" : "Você consegue bater essa marca?" : "Em quantos passos você consegue?", 540, 1514, 50, lime, 965);
		const q = qrcode(0, "M");
		q.addData(link, "Byte");
		q.make();
		const n = q.getModuleCount(), z = Math.floor(321 / (n + 8)), size = (n + 8) * z;
		const x = 143 + Math.floor((321 - size) / 2), y = 1547 + Math.floor((321 - size) / 2);
		g.fillStyle = "#ffffff";
		g.fillRect(x, y, size, size);
		g.fillStyle = blue;
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) g.fillRect(x + (j + 4) * z, y + (i + 4) * z, z, z);
		text("SUA VEZ.", 506, 1680, 92, cream, 459, "Poster", "left");
		text("Leia o QR Code", 506, 1747, 43, "#cad8ff", 454, "Grotesk", "left");
		text("e aceite o duelo.", 506, 1799, 43, "#cad8ff", 454, "Grotesk", "left");
	}
	async function saveCard(link, day, mark) {
		const photo = new Image();
		photo.src = "noite.png";
		await Promise.all([
			photo.decode(),
			document.fonts.load("92px Poster"),
			document.fonts.load("43px Grotesk")
		]);
		const canvas = document.createElement("canvas");
		paintCard(canvas, photo, link, day, mark);
		const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
		if (!blob) throw Error("imagem indisponível");
		const a = document.createElement("a");
		a.download = "Gatuno-" + day + ".png";
		a.href = URL.createObjectURL(blob);
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(a.href), 45e3);
	}
	var init_card = __esmMin((() => {
		init_qrcode();
	}));

// game/league.mjs
	const clean = (s) => String(s ?? "").replace(/[&<>"']/g, (k) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		"\"": "&quot;",
		"'": "&#39;"
	})[k]);
	const short = (d) => d.slice(8) + "/" + d.slice(5, 7);
	const random = () => Math.floor(Math.random() * 92160);
	const shareUrl = (day, id = "") => {
		const u = new URL(location.pathname, location.origin);
		u.searchParams.set("d", day);
		if (id) u.searchParams.set("r", id);
		return u.href;
	};
	const wa = (text) => "https://wa.me/?text=" + encodeURIComponent(text);
	function league({ $, icon, read, write, setSound, play, modal, head, home, start, close, isOpen, running, getStage, say, restore }) {
		let player = read("device", "");
		if (!/^[a-f0-9]{32}$/.test(player)) {
			player = Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), (v) => v.toString(16).padStart(2, "0")).join("");
			write("device", player);
		}
		let alias = read("name", null);
		if (!nickname(alias)) {
			alias = random();
			write("name", alias);
		}
		const params = new URL(location.href).searchParams, initial = params.get("d");
		let currentCard = null, day = dayAt(), rival = null, snapshot = null, result = null, serverBias = 0, submitted = false, seq = 0, posting = false, error = "", completed = false;
		const today = () => dayAt(Date.now() + serverBias);
		const clickable = (id, fn) => {
			if ($(id)) $(id).onclick = fn;
		};
		const show = (mode, html) => {
			modal(mode, "<div class=\"league\">" + html + "</div>");
			tick();
		};
		const button = (id, txt, style = "plain", symbol = "") => "<button id=\"" + id + "\" class=\"" + style + "\">" + (symbol ? icon(symbol) : "") + txt + "</button>";
		const newGoal = () => {
			day = today();
			rival = null;
			snapshot = null;
			result = null;
			submitted = false;
			error = "";
		};
		const banner = () => "<div class=\"target\">" + icon("time") + "<span>" + clean(rival.alias) + "<b>" + rival.steps + " passos</b></span></div>";
		function tick() {
			if (!$("dayLabel")) return;
			const d = today(), end = Date.parse(add(d, 1) + "T03:00:00Z"), sec = Math.max(0, Math.ceil((end - Date.now() - serverBias) / 1e3));
			const remain = [
				Math.floor(sec / 3600),
				Math.floor(sec / 60) % 60,
				sec % 60
			].map((n) => String(n).padStart(2, "0")).join(":");
			$("dayLabel").textContent = (read("wonDay", "") === d ? "Concluído · " : "Vira em ") + remain;
			if ($("resetTime")) $("resetTime").textContent = remain;
			if ($("todayState") && day !== d) $("todayState").textContent = "O dia virou. O treino continua disponível.";
		}
		async function request(d, id, run) {
			const u = new URL("/api/daily", location.origin);
			u.searchParams.set("d", d);
			if (id) u.searchParams.set("r", id);
			const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 9e3);
			try {
				const r = location.hostname === "onecio.github.io" ? await fetch(endpoint(), {
					method: "POST",
					body: JSON.stringify({
						op: "daily",
						key: player,
						d,
						r: id,
						run
					}),
					credentials: "omit",
					referrerPolicy: "no-referrer",
					cache: "no-store",
					signal: ac.signal
				}) : await fetch(u, {
					headers: {
						"X-Gatuno-Player": player,
						...run ? { "Content-Type": "application/json" } : {}
					},
					method: run ? "POST" : "GET",
					body: run ? JSON.stringify(run) : void 0,
					cache: "no-store",
					signal: ac.signal
				});
				const data = await r.json();
				if (!r.ok || !data.daily) throw Object.assign(new Error(data.error || "Ranking indisponível."), { code: r.status });
				serverBias = data.now - Date.now();
				if (data.day === data.today && data.daily.me) write("wonDay", data.day);
				return data;
			} finally {
				clearTimeout(timer);
			}
		}
		function released() {
			seq++;
			if (completed && params.has("d")) window.history.replaceState(null, "", location.pathname);
			newGoal();
		}
		function init() {
			completed = true;
			tick();
			setInterval(tick, 1e3);
			$("dailyBtn").onclick = () => {
				newGoal();
				openDay();
			};
			$("rankBtn").onclick = () => {
				newGoal();
				openRanking(today());
			};
			if (params.has("d")) {
				if (initial === "hoje") return openDay("", false);
				if (valid$1(initial) && initial <= today() && initial >= add(today(), -30)) {
					day = initial;
					openDay(params.get("r") || "", false);
				} else invalid();
			}
		}
		function invalid() {
			show("expired", head("Convite") + "<h2>Esse golpe já passou</h2><p>Os convites duram 30 dias. Um novo telhado já espera por você.</p>" + button("now", "Desafio de hoje", "primary", "calendar"));
			clickable("now", () => {
				newGoal();
				openDay();
			});
		}
		function startDaily() {
			seq++;
			start(-1);
		}
		function invite() {
			const link = shareUrl(today());
			window.open(wa("🐈‍⬛ Aposto que você não consegue roubar a Lua em menos passos que eu. Pegue o peixe e me mande seu resultado!\n" + link), "_blank", "noopener,noreferrer");
		}
		function shareBlock(mark, d = day) {
			const tag = mark?.id ? mark : null, link = shareUrl(d, tag?.id);
			currentCard = {
				link,
				d,
				tag: tag ? {
					...tag,
					perfect: tag.steps === board(d).par
				} : null
			};
			const text = tag ? "🐈‍⬛ GATUNO • " + short(d) + "\n" + tag.alias + " roubou a Lua e o peixe em " + tag.steps + " passos. " + (tag.steps === board(d).par ? "É a rota perfeita. Você também consegue?" : "Consegue fazer melhor?") + "\n" + link : "🐈‍⬛ GATUNO • " + short(d) + "\nUma Lua, um peixe e um gato que volta no tempo. Quem resolve em menos passos?\n" + link;
			return "<div class=\"send\"><a class=\"wa\" aria-label=\"Desafiar pelo WhatsApp\" target=\"_blank\" rel=\"noreferrer noopener\" href=\"" + clean(wa(text)) + "\">" + icon("wa") + "Desafiar pelo WhatsApp</a><button class=\"plain\" id=\"copyDuel\" data-link=\"" + clean(link) + "\" title=\"Copiar link\" aria-label=\"Copiar link\">" + icon("copyIcon") + "</button></div><button id=\"cardBtn\">Baixar cartão para o Status</button><div id=\"feedback\" role=\"status\"></div>";
		}
		function copyAction() {
			const card = currentCard;
			clickable("cardBtn", async () => {
				let btn = $("cardBtn");
				btn.disabled = true;
				btn.textContent = "Preparando cartão…";
				try {
					const { saveCard } = await Promise.resolve().then(() => (init_card(), card_exports));
					await saveCard(card.link, card.d, card.tag);
					btn.textContent = "Baixar novamente";
				} catch {
					btn.textContent = "Tentar baixar novamente";
				}
				btn.disabled = false;
			});
			clickable("copyDuel", async () => {
				const link = $("copyDuel").dataset.link, box = $("feedback");
				try {
					await navigator.clipboard.writeText(link);
					box.textContent = "Link copiado!";
				} catch {
					box.innerHTML = "<input readonly aria-label=\"Link do desafio\" value=\"" + clean(link) + "\">";
					box.firstElementChild.select();
				}
			});
		}
		function weekLine(s) {
			if (!s) return "";
			const days = s.week.map((yes, i) => {
				let d = add(s.today, i - 6), lab = [
					"D",
					"S",
					"T",
					"Q",
					"Q",
					"S",
					"S"
				][new Date(d).getUTCDay()];
				return "<i class=\"" + (yes ? "lit " : "") + (i === 6 ? "latest" : "") + "\" title=\"" + short(d) + (yes ? " · concluído" : "") + "\">" + (yes ? icon("paw") : lab) + "</i>";
			}).join("");
			return "<div class=\"week\"><strong>" + icon("fire") + s.streak + (s.streak === 1 ? " dia" : " dias") + "</strong><div>" + days + "</div></div>";
		}
		function pregame(s, fail = false, missing = false) {
			const l = board(day), past = day !== today(), rec = s?.daily?.me;
			let html = head(past ? "Arquivo · " + short(day) : "Desafio diário · " + short(day)) + "<h2>" + (rival ? "Duelo no telhado" : past ? "Viagem no tempo" : "O golpe do dia") + "</h2>";
			if (rival) html += banner();
			else if (rec) html += "<div class=\"own\">" + icon("cup") + " Recorde · " + rec.steps + " passos · " + rec.place + "º lugar</div>";
			html += "<div class=\"mission\">" + icon("fish") + "<div>Leve o peixe até a Lua.<small>Pise " + (l.pads.length > 1 ? "nas patas coloridas" : "na pata azul") + " para criar " + l.pads.length + (l.pads.length === 1 ? " eco." : " ecos.") + " Quem usar menos passos vence.</small></div></div>";
			if (missing) html += "<p class=\"small\">Marca não encontrada. O tabuleiro está disponível.</p>";
			if (fail) html += "<p class=\"small\">O placar está fora do ar. Você pode jogar e tentar enviar no fim.</p>";
			html += weekLine(s);
			html += "<div class=\"dActions\">" + button("take", rival ? "Aceitar duelo" : past ? "Jogar de novo" : rec ? "Melhorar marca" : "Jogar agora", "primary", "paw") + button("seeRank", "Ranking", "plain", "cup") + "</div><p class=\"small\" id=\"todayState\">" + (past ? "Duelo de outro dia. O resultado vale só para você." : "Próxima Lua em <b id=\"resetTime\"></b> · horário de Brasília") + "</p>" + shareBlock(rec);
			const pending = read("pending", null);
			const unsent = !past && pending?.day === day && verify(day, pending.moves);
			if (unsent && (!rec || rec.steps > unsent.steps)) html += button("prev", "Recuperar rota de " + unsent.steps + " passos", "link");
			if (past) html += button("now", "Jogar o desafio de hoje", "link");
			show("brief", html);
			copyAction();
			clickable("prev", () => {
				startDaily();
				restore(pending.moves);
			});
			clickable("take", startDaily);
			clickable("seeRank", () => openRanking(day));
			clickable("now", () => {
				newGoal();
				openDay();
			});
		}
		async function openDay(id = "", sound = true) {
			if (sound) {
				setSound();
				play("button");
			}
			const n = ++seq;
			if (id) show("brief", head("Convite · " + short(day)) + "<h2>Duelo no telhado</h2><p>Conferindo a marca do rival…</p>");
			else pregame(snapshot);
			try {
				const data = await request(day, id);
				if (n !== seq || isOpen() !== "brief") return;
				snapshot = data;
				rival = data.rival;
				pregame(data, false, !!id && !rival);
			} catch (e) {
				if (n !== seq || isOpen() !== "brief") return;
				if (e.code === 410) return invalid();
				pregame(null, true, !!id);
			}
		}
		function prepare(l) {
			const active = l.k === -1;
			$("hintBtn").innerHTML = active ? icon("cup") + "Ranking" : icon("info") + "Dica";
			$("hintBtn").title = active ? "Ranking do dia" : "Ver próximo passo (H)";
			$("back").innerHTML = icon(active ? "home" : "map");
			$("back").title = active ? "Menu do desafio" : "Escolher fase";
			$("back").setAttribute("aria-label", $("back").title);
			$("rivalBar").hidden = !active || !rival;
			if (!active) return;
			result = null;
			submitted = false;
			error = "";
			$("levelName").textContent = rival ? "Duelo no telhado" : "O golpe do dia";
			$("level").textContent = (day === today() ? "Desafio diário" : "Revanche") + " · " + short(day);
			if (rival) $("rivalBar").textContent = rival.alias + " · " + rival.steps + " passos";
		}
		function menu() {
			show("gameMenu", head("Desafio · " + short(day)) + "<h2>Fuga planejada?</h2>" + button("resume", "Continuar", "primary", "paw") + "<div class=\"pair\">" + button("score", "Ranking", "plain", "cup") + button("leave", "Início", "plain", "home") + "</div>");
			clickable("resume", close);
			clickable("score", () => openRanking(day));
			clickable("leave", home);
		}
		function finish(q, moves) {
			result = {
				day,
				moves,
				fish: q.fish,
				steps: q.total,
				par: getStage().par
			};
			submitted = false;
			error = "";
			if (q.fish && day === today() && moves.length <= 256) {
				const prev = read("pending", null);
				if (prev?.day !== day || !verify(day, prev.moves) || moves.length <= prev.moves.length) write("pending", {
					day,
					moves
				});
			}
		}
		async function submit() {
			if (!result || posting) return;
			const current = result;
			posting = true;
			error = "";
			const btn = $("submit");
			if (btn) {
				btn.textContent = "Validando a rota…";
				btn.disabled = true;
			}
			try {
				const data = await request(current.day, rival?.id, {
					day: current.day,
					moves: current.moves,
					alias
				});
				if (current !== result) return;
				snapshot = data;
				submitted = true;
				play("coins");
				if ((read("pending", null)?.moves?.length ?? 0) >= data.daily.me.steps) write("pending", null);
			} catch (e) {
				if (current === result) error = e.code ? e.message : "Conexão interrompida. Sua rota está salva. Tente de novo.";
			} finally {
				posting = false;
				if (isOpen() === "win" && result === current) victory();
			}
		}
		function victory() {
			if (!result) return;
			const r = result, me = snapshot?.daily?.me, past = r.day !== today(), can = r.fish && r.steps <= 256 && !past;
			const diff = rival ? rival.steps - r.steps : 0;
			let title = !r.fish ? "Faltou o peixe!" : rival ? diff > 0 ? "Você venceu!" : diff === 0 ? "Empate!" : "Quase lá!" : r.steps === r.par ? "Golpe perfeito!" : "Lua no bolso!";
			let desc = r.steps + " passos · meta de " + r.par;
			if (rival && r.fish) desc = clean(rival.alias) + " fez " + rival.steps + ". Você fez " + r.steps + ".";
			let html = head("Desafio · " + short(r.day)) + "<h2>" + title + "</h2><p>" + desc + "</p>";
			if (!r.fish) html += "<p>Leve o peixe junto para entrar no ranking.</p>";
			else if (past) html += "<p>O placar deste dia já fechou. A revanche continua valendo entre vocês.</p>";
			else if (r.steps > 256) html += "<p>Complete em até 256 movimentos para pontuar.</p>";
			if (can && !submitted) html += "<div class=\"identity\"><div><small>Seu apelido</small><b id=\"chosen\">" + clean(nickname(alias)) + "</b></div><button class=\"tool\" id=\"reroll\" aria-label=\"Sortear outro apelido\" title=\"Sortear outro apelido\">" + icon("dice") + "</button></div>" + button("submit", posting ? "Validando…" : me ? "Conferir minha marca" : "Entrar no ranking", "primary full", "cup") + "<p class=\"small\">O placar mostra seu apelido e seu resultado. Vale a melhor rota deste navegador.</p>";
			if (error) html += "<p role=\"alert\">" + clean(error) + "</p>";
			if (can && submitted && me) html += "<div class=\"own\">" + icon("cup") + me.place + "º lugar · " + me.steps + " passos · " + me.points + " pts</div><p class=\"small\">" + clean(me.alias) + (me.steps < r.steps ? " · Mantida sua melhor marca." : " · Rota confirmada!") + "</p>" + weekLine(snapshot);
			html += "<div class=\"dActions\">" + button("retryDaily", rival ? "Revanche" : "Repetir", can ? "plain" : "primary", "reset") + button("seeRank", "Ranking", "plain", "cup") + "</div>";
			if (can && !submitted && !me) html += "<p class=\"small\">Entre no ranking para incluir sua marca no convite.</p>";
			html += shareBlock(me) + button("leave", "Voltar ao início", "link");
			show("win", html);
			clickable("close", home);
			if (posting && $("submit")) $("submit").disabled = true;
			clickable("reroll", () => {
				alias = random();
				write("name", alias);
				$("chosen").textContent = nickname(alias);
				play("button");
			});
			clickable("submit", submit);
			clickable("retryDaily", () => start(-1, true));
			clickable("seeRank", () => openRanking(day));
			clickable("leave", home);
			copyAction();
		}
		function list(s, weekly = false) {
			const b = weekly ? s.weekly : s.daily;
			const row = (r) => "<li class=\"" + (r.mine ? "mine" : "") + "\"><strong>" + r.place + "º</strong><span>" + clean(r.alias) + (r.mine ? " <em>você</em>" : "") + "</span><b>" + (weekly ? r.points + " pts" : r.steps + " passos") + "</b></li>";
			let html = head("Classificação") + "<h2>Ranking</h2><div class=\"tabs\"><button id=\"dayTab\" aria-pressed=\"" + !weekly + "\">" + short(s.day) + "</button><button id=\"weekTab\" aria-pressed=\"" + weekly + "\">Últimos 7 dias</button></div>";
			if (b.entries.length) {
				html += "<ol class=\"ranks\">" + b.entries.map(row).join("") + "</ol>";
				if (b.me && !b.entries.some((r) => r.mine)) html += "<ol class=\"ranks me\">" + row(b.me) + "</ol>";
			} else html += "<div class=\"empty\">" + icon("cup") + "<b>O pódio está livre.</b>Seja a primeira pessoa a registrar uma rota.</div>";
			html += "<p class=\"small\">" + (weekly ? "Sua melhor rota de cada dia vale até 100 pontos. Cada passo extra custa 3, com mínimo de 10 por dia." : "Menos passos vence. É preciso pegar o peixe. Empates dividem a posição.") + (b.count > 25 ? " As 25 primeiras marcas estão na lista." : "") + "</p>";
			html += weekLine(s);
			if (running()) html += button("return", result ? "Ver resultado" : "Continuar", "primary", "paw");
			else html += button("take", rival ? "Aceitar duelo" : "Jogar o desafio", "primary", "paw");
			html += shareBlock(s.daily.me);
			show("ranking", html);
			copyAction();
			clickable("dayTab", () => list(s));
			clickable("weekTab", () => list(s, true));
			clickable("take", startDaily);
			clickable("return", () => result ? victory() : close());
		}
		async function openRanking(d) {
			setSound();
			play("button");
			const n = ++seq;
			show("ranking", head("Classificação") + "<h2>Ranking</h2><p>Conferindo as rotas…</p>");
			try {
				const s = await request(d, rival?.id);
				if (seq !== n || isOpen() !== "ranking") return;
				snapshot = s;
				list(s);
			} catch {
				if (seq !== n || isOpen() !== "ranking") return;
				show("ranking", head("Classificação") + "<h2>Sem conexão</h2><p>Não consegui consultar o ranking agora.</p>" + button("refresh", "Tentar novamente", "primary"));
				clickable("refresh", () => openRanking(d));
			}
		}
		return {
			init,
			day: () => day,
			prepare,
			menu,
			finish,
			victory,
			openRanking,
			invite,
			released
		};
	}

// game/play.mjs
	function mount(edition = null) {
		const levels = edition?.levels || Heist.defs, end = levels.length - 1;
		const prefix = edition ? "gt-v3-" : location.hostname === "onecio.github.io" ? "gt-v2-" : "gt4-";
		const $ = (s) => document.getElementById(s), H = Heist, A = Art, canvas = $("board"), c = canvas.getContext("2d"), city = $("city"), bg = city.getContext("2d"), fx = $("spark"), fxc = fx.getContext("2d");
		const icon = (name) => "<svg aria-hidden=\"true\"><use href=\"#" + name + "\"/></svg>", num = (i) => ("0" + i).slice(-2), colors = {
			a: "azul",
			b: "rosa",
			c: "laranja"
		};
		const music = new Audio("fuga.mp3");
		music.loop = true;
		music.volume = .32;
		music.preload = "auto";
		const src = new Audio("miau.mp3");
		src.preload = "auto";
		const clips = {
			tap: [
				.51,
				.18,
				.36
			],
			step: [
				1.52,
				.18,
				.52
			],
			meow: [
				2,
				.65,
				.32
			],
			fish: [
				2.93,
				.79,
				.38
			],
			lock: [
				6,
				.29,
				.5
			],
			rewind: [
				8.03,
				2.55,
				.27
			],
			bonk: [
				10.97,
				.34,
				.37
			],
			coins: [
				12.96,
				1.2,
				.52
			],
			button: [
				15.98,
				.16,
				.35
			],
			mau: [
				17.99,
				.55,
				.28
			]
		};
		let ac, buf, primed = false, ready = false, loading = false;
		const read = (k, d) => {
			try {
				return JSON.parse(localStorage.getItem(prefix + k)) ?? d;
			} catch {
				return d;
			}
		}, write = (k, d) => {
			try {
				localStorage.setItem(prefix + k, JSON.stringify(d));
			} catch {}
		};
		let sound = !!read("sound", true), bests = read("scores", []), last = +read("last", edition ? 9 : 0) || 0;
		if (!Array.isArray(bests)) bests = [];
		const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
		function labelSound() {
			$("audioBtn").innerHTML = icon(sound ? "snd" : "off");
			$("audioBtn").setAttribute("aria-label", sound ? "Desligar som" : "Ligar som");
			$("audioBtn").setAttribute("aria-pressed", String(sound));
		}
		labelSound();
		function setSound() {
			if (!sound || document.hidden) return;
			primed = true;
			if (!ac) try {
				ac = new (window.AudioContext || window.webkitAudioContext)();
			} catch {}
			if (ac?.state === "suspended") ac.resume().catch(() => {});
			if (ac && !ready && !loading) {
				loading = true;
				fetch("miau.mp3").then((v) => v.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => {
					buf = b;
					ready = true;
				}).catch(() => {}).finally(() => {
					loading = false;
				});
			}
			if (music.paused) music.play().catch(() => {});
		}
		function play(name, rate = 1) {
			if (!sound || !primed || document.hidden) return;
			let [at, dur, gain] = clips[name];
			if (buf && ac) {
				let s = ac.createBufferSource(), g = ac.createGain();
				s.buffer = buf;
				s.connect(g);
				g.connect(ac.destination);
				s.playbackRate.value = rate;
				g.gain.setValueAtTime(gain, ac.currentTime);
				g.gain.setValueAtTime(gain, ac.currentTime + .8 * dur / rate);
				g.gain.linearRampToValueAtTime(0, ac.currentTime + dur / rate);
				s.start(0, at, dur);
			} else {
				let e = src.cloneNode();
				e.currentTime = at;
				e.volume = gain;
				e.playbackRate = rate;
				e.play().catch(() => {});
				setTimeout(() => {
					e.pause();
					e.removeAttribute("src");
				}, dur / rate * 1e3);
			}
		}
		$("audioBtn").onclick = () => {
			sound = !sound;
			write("sound", sound);
			labelSound();
			if (sound) {
				setSound();
				play("mau");
			} else {
				music.pause();
				if (ac) ac.suspend().catch(() => {});
			}
		};
		document.addEventListener("visibilitychange", () => {
			if (document.hidden) music.pause();
			else if (primed) setSound();
		});
		for (let i = 0; i < 53; i++) {
			let b = document.createElement("b"), s = i % 4 * .8 + .9;
			b.style = "left:" + i * 13.73 % 97 + "%;top:" + i * 63.9 % 84 + "%;height:" + s + "px;width:" + s + "px;animation-delay:-" + i * .57 + "s";
			$("dust").appendChild(b);
		}
		let l, q, par, playing = false, history = [], dir = 1, display, hot = [], hint = -1, anim = null, freeze = 0, burst = null, queue = [], dialogType = "", task = null, nextAt = 0, message = "", messageUntil = 0, showEnding = 0, conf = [], wonDelay = 0, w = 0, h = 0, dpi = 1, lastBg = 0, currentTap = null;
		const mod = $("modal"), panel = $("panel");
		function score(k) {
			return bests[k] || {};
		}
		function medals(k) {
			let s = score(k);
			return (s.done ? 1 : 0) + (s.fish ? 1 : 0) + (s.perfect ? 1 : 0);
		}
		function nDone() {
			return bests.filter((s) => s?.done).length;
		}
		function maxUnlocked(k = last) {
			let first = edition && k >= 9 ? 9 : 0, i = first;
			while (i < first + 8 && score(i).done) i++;
			return i;
		}
		function totalMedals() {
			return levels.reduce((n, _, i) => n + medals(i), 0);
		}
		function home() {
			comp.released();
			close();
			playing = false;
			queue = [];
			conf = [];
			fxc.clearRect(0, 0, fx.width, fx.height);
			$("homeScreen").hidden = false;
			$("game").hidden = true;
			$("blackout").hidden = true;
			showEnding = 0;
			$("start").querySelector("span").textContent = nDone() === levels.length ? "Jogar de novo" : nDone() > 0 ? "Continuar" : edition ? "Eclipse" : "Jogar";
			extra?.refresh();
		}
		function close() {
			if (mod.open) mod.close();
			dialogType = "";
			if (playing && !q.won) canvas.focus({ preventScroll: true });
		}
		function modal(type, html) {
			queue = [];
			hot = [];
			dialogType = type;
			panel.innerHTML = html;
			if (!mod.open) mod.showModal();
			mod.scrollTop = 0;
			let cl = $("close");
			if (cl) cl.onclick = () => {
				play("button");
				if (playing && q.won) won();
				else close();
			};
		}
		function head(title, home = false) {
			return "<div class=\"top\"><span class=\"eyebrow\">" + title + "</span><button id=\"close\" aria-label=\"Fechar\" class=\"tool\">" + icon("close") + "</button></div>";
		}
		function showLevels() {
			setSound();
			play("button");
			let s = "";
			for (let k = 0; k < levels.length; k++) {
				if (edition && k % 9 === 0) s += "<div class=\"chapter\">" + (k ? "02 &nbsp; Corrida do eclipse" : "01 &nbsp; O roubo da Lua") + "</div>";
				let locked = k > maxUnlocked(k), a = score(k);
				s += "<button class=\"cell " + ((playing ? l.k : maxUnlocked()) === k ? "sel" : "") + "\" data-i=\"" + k + "\" " + (locked ? "disabled" : "") + " aria-label=\"Fase " + (k + 1) + " " + levels[k][0] + (locked ? ", bloqueada" : ", " + medals(k) + " de 3") + "\"><b>" + num(k + 1) + "</b><i>" + (locked ? icon("lock") : [
					"moon",
					"fish",
					"time"
				].map((v, j) => "<span class=\"" + ([
					a.done,
					a.fish,
					a.perfect
				][j] ? "" : "dim") + "\">" + icon(v) + "</span>").join("")) + "</i></button>";
			}
			modal("map", head(edition ? "18 telhados" : "Nove telhados") + "<h2>Plano de fuga</h2><p>" + nDone() + " de " + levels.length + " luas &nbsp; · &nbsp; " + totalMedals() + " de " + levels.length * 3 + " medalhas</p><div id=\"grid\">" + s + "</div><button id=\"goHome\" class=\"plain\">" + icon("home") + " Início</button>");
			panel.querySelectorAll("[data-i]").forEach((e) => e.onclick = () => start(+e.dataset.i));
			$("goHome").onclick = home;
		}
		function how() {
			setSound();
			play("button");
			let row = (ico, co, s) => "<div class=\"howline\"><span style=\"color:" + co + "\">" + icon(ico) + "</span><span>" + s + "</span></div>";
			modal("how", head("Manual do gatuno") + "<h2>O truque do tempo</h2>" + row("paw", "#69ecff", "Toque num piso em linha reta ou use as setas. Alcance a pata colorida para gravar seu caminho.") + row("undo", "#b39eff", "O tempo volta. Seu eco refaz os passos e fica na pata, abrindo a trava da mesma cor.") + row("pause", "#fbf0d4", "Cada jogada sua move os ecos. Toque no gato ou em Esperar para dar um passo sem sair do lugar.") + row("moon", "#ffe297", "Com todas as travas abertas, pegue a Lua. Evite entrar no vermelho. Os redemoinhos são portais.") + row("fish", "#ffbc52", "Ganhe medalhas por terminar, pegar o peixe e igualar a meta de passos com o peixe.") + (edition ? row("time", "#56e9de", "Setas duplas são trampolins. Pise nelas para saltar sobre o vazio. No duelo, leve o peixe até a Lua antes do rival.") : "") + "<button class=\"primary\" id=\"ok\">" + (playing ? "Voltar ao jogo" : "Começar") + "</button>");
			$("ok").onclick = () => {
				if (playing) close();
				else start(maxUnlocked());
			};
		}
		mod.addEventListener("cancel", (e) => {
			e.preventDefault();
			if (dialogType === "win") {
				if (l.k === -1) home();
				else showLevels();
			} else if (playing && q.won) won();
			else close();
		});
		mod.addEventListener("click", (e) => {
			if (e.target !== mod) return;
			let r = mod.getBoundingClientRect();
			if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
			if (playing && q.won) won();
			else close();
		});
		function notice(a = "", duration = 1900, color = "notice") {
			message = a;
			messageUntil = performance.now() + duration;
			$("prompt").className = a ? color : "";
			$("prompt").textContent = a || promptText();
		}
		function promptText() {
			let goal = ([5, 6].includes(l.k) ? ["b", "a"] : l.pads).find((id) => !H.record(q, id)), wait = 0;
			for (let r of q.rs) wait = Math.max(wait, r.path.length - 1 - H.ticks(q));
			if (q.won) return "Lua no bolso!";
			if (l.k === -1) {
				if (!q.rs.length && q.total < 3) return "Pise nas patas coloridas para gravar os ecos. Pegue o peixe e a Lua.";
				if (goal) return "Grave um eco em cada pata. Cada um abre a trava da sua cor.";
				if (wait > 1) return "Os ecos estão a caminho. Mova o gato ou use Esperar.";
				if (!q.fish) return "Pegue o peixe antes de chegar à Lua para pontuar.";
				return "Tudo pronto. A Lua é sua!";
			}
			if (l.k === 9 && !q.rs.length) return "Vá até a pata azul. Seu eco vai abrir a trava da Lua.";
			if (l.k === 9 && q.path.length === 1) return "Pise na seta turquesa à direita e salte sobre o vão.";
			if (l.k === 10 && !q.rs.length) return "Use o trampolim da direita para chegar ao peixe.";
			if (l.k === 0 && !q.rs.length) return "Toque na pata azul ou use as setas para chegar até ela.";
			if (l.k === 0 && wait > 0) return "Agora vá até a Lua. Seu eco pisa na pata por você.";
			if (l.k === 1 && q.rs.length && wait > 1) return "Faltam " + wait + " passos pro eco chegar. Use Esperar.";
			if (l.k === 2 && !q.rs.length) return "Vermelho bloqueia a entrada. Espere para abrir passagem.";
			if (l.k === 5 && H.record(q, "b") && !H.record(q, "a")) return "Entre no redemoinho roxo e saia do outro lado.";
			if (goal) return "Alcance a pata " + colors[goal] + ". Grave um eco para cada trava.";
			if (wait > 1) return "Os ecos repetem seus passos. Caminhe ou use Esperar.";
			if (!q.fish) return "Caminho livre! Leve o peixe e pegue a Lua.";
			return "Peixe no bolso. Pegue a Lua!";
		}
		function update() {
			let wait = q.rs.some((r) => H.ticks(q) < r.path.length - 1);
			$("echoes").innerHTML = icon("paw") + q.rs.length + "/" + l.pads.length + " " + (l.pads.length > 1 ? "ecos" : "eco");
			$("moves").innerHTML = icon("time") + q.total + " / " + par;
			$("moves").title = "Passos dados / meta com o peixe";
			$("fishStat").innerHTML = icon("fish") + (q.fish ? "1/1" : "0/1");
			$("fishStat").style.opacity = q.fish ? "1" : ".72";
			$("undoBtn").disabled = !history.length;
			$("waitBtn").classList.toggle("need", wait && l.k === 1 && H.ticks(q) < 5);
			if (!message) notice();
		}
		function size() {
			if (!playing) return;
			dpi = Math.min(2.25, window.devicePixelRatio || 1);
			for (let [e, k] of [
				[canvas, c],
				[city, bg],
				[fx, fxc]
			]) {
				let r = e.getBoundingClientRect();
				e.width = Math.round(r.width * dpi);
				e.height = Math.round(r.height * dpi);
				k.setTransform(dpi, 0, 0, dpi, 0, 0);
				if (e === canvas) {
					w = r.width;
					h = r.height;
				}
			}
			display = A.layout(l, w, h);
			lastBg = -1e5;
		}
		window.addEventListener("resize", size);
		if (window.ResizeObserver) new ResizeObserver(() => {
			if (playing) size();
		}).observe($("well"));
		function start(k, again = false) {
			const daily = k === -1;
			if (!daily) k = Math.max(0, Math.min(maxUnlocked(k), k));
			setSound();
			if (!again) play(k === 0 ? "meow" : "button");
			else play("lock", .84);
			close();
			l = daily ? board(comp.day()) : (edition?.stage || H.stage)(k);
			q = H.init(l);
			history = [];
			par = daily ? l.par : H.solve(l, q).length;
			playing = true;
			hot = [];
			hint = -1;
			dir = 1;
			freeze = 0;
			queue = [];
			anim = null;
			burst = null;
			wonDelay = 0;
			conf = [];
			showEnding = 0;
			message = "";
			nextAt = 0;
			task = null;
			$("blackout").hidden = true;
			$("ripple").hidden = true;
			$("homeScreen").hidden = true;
			$("game").hidden = false;
			$("levelName").textContent = l.name;
			$("level").textContent = "Telhado " + num(k + 1) + " / " + num(levels.length);
			if (!daily) {
				last = k;
				write("last", k);
			}
			comp.prepare(l);
			size();
			update();
			canvas.focus({ preventScroll: true });
		}
		function undo() {
			if (!history.length || !playing || q.won) return;
			let a = history.pop();
			q = a.q;
			dir = a.dir;
			queue = [];
			freeze = 0;
			anim = null;
			hint = -1;
			hot = [];
			burst = null;
			task = null;
			nextAt = 0;
			$("ripple").hidden = true;
			message = "";
			update();
			play("button", .85);
		}
		function hintMe() {
			if (!playing || q.won || freeze) return;
			if (l.k === -1) {
				comp.openRanking(l.day);
				return;
			}
			queue = [];
			let solution = H.solve(l, q) || H.solve(l, q, false);
			if (!solution) return notice("Desfaça o último passo ou reinicie este telhado.");
			let d = solution[0];
			hint = H.near(l, H.here(q), H.D[d]);
			notice(d === 4 ? "Use Esperar uma vez. O tempo avança sem mover o gato." : "Dê um passo para " + [
				"a direita.",
				"a esquerda.",
				"baixo.",
				"cima."
			][d], 3200);
			play("button");
		}
		function feedback(error) {
			let a = {
				wall: "Escolha um piso vizinho ou em linha reta.",
				laser: "Feixe vermelho! Use Esperar e tente de novo.",
				early: "Seu eco ainda está a caminho. Use Esperar.",
				locked: "Grave um eco em cada pata antes de pegar a Lua.",
				soon: "O último eco está a caminho. Use Esperar."
			};
			notice(error.startsWith("key") ? "Ative a pata " + colors[error.slice(-1)] + " para abrir a trava." : a[error] || a.wall, 1800, "warning");
			play("bonk");
			queue = [];
			if (!reduce) canvas.animate([
				{ transform: "translateX(0)" },
				{ transform: "translateX(-3px)" },
				{ transform: "translateX(4px)" },
				{ transform: "translateX(0)" }
			], { duration: 145 });
		}
		function ask(ds, append = false) {
			if (!playing || q.won || mod.open || freeze) return;
			if (!append) queue = [];
			for (let d of ds) if (queue.length < 8) queue.push(d);
			if (nextAt <= performance.now()) advance(performance.now());
		}
		function advance(now) {
			if (!queue.length || freeze || q.won || mod.open) return;
			let d = queue.shift(), r = H.move(l, q, d);
			if (r.error) {
				feedback(r.error);
				return;
			}
			history.push({
				q,
				dir,
				d
			});
			if (d < 2) dir = d === 1 ? -1 : 1;
			hot = [];
			hint = -1;
			message = "";
			notice();
			let dur = reduce ? 50 : 155;
			anim = {
				start: now,
				dur,
				k: 0
			};
			nextAt = now + dur + 15;
			let st = r.state;
			if (r.save) {
				q = {
					...q,
					path: st.rs.at(-1).path,
					total: st.total,
					fish: st.fish
				};
				queue = [];
				freeze = now + (reduce ? 340 : 900);
				task = {
					state: st,
					id: r.save,
					at: r.to,
					start: now + dur
				};
				play("rewind", 1.85);
				notice("O tempo voltou. Seu eco vai repetir a rota.", 1650);
			} else {
				q = st;
				if (r.warp) queue = [];
				if (r.take) {
					play("fish");
					burst = {
						i: r.to,
						time: now + 75,
						color: "#ffd047"
					};
					notice("Peixe capturado!", 1050);
				} else if (r.warp) play("rewind", 2.65);
				else if (q.rs.some((item) => item.path.length - 1 === H.ticks(q))) {
					play("lock");
					notice("Trava aberta pelo seu eco!", 1100);
				} else play(d === 4 ? "button" : "step", .94 + q.total * 3 % 7 * .034);
				if (q.won) {
					queue = [];
					if (l.k === -1) comp.finish(q, history.map((h) => h.d));
					else {
						let old = score(l.k);
						extra?.beforeWin();
						let perfect = q.total <= par && q.fish;
						bests[l.k] = {
							done: true,
							fish: old.fish || q.fish,
							perfect: old.perfect || perfect,
							record: q.fish ? Math.min(q.total, old.record ?? 1e6) : old.record
						};
						write("scores", bests);
						write("last", Math.min(end, l.k + 1));
						last = Math.min(end, l.k + 1);
					}
					wonDelay = now + 680;
					burst = {
						i: r.to,
						time: now + 80,
						color: "#efef75"
					};
					play("coins");
					notice("Lua no bolso!", 1200);
					confetti(now);
				}
			}
			update();
		}
		function confetti(t) {
			if (reduce) return;
			for (let i = 0; i < 105; i++) conf.push({
				start: t,
				x: innerWidth * .5,
				y: innerHeight * .42,
				vx: (Math.random() - .5) * Math.min(950, innerWidth * 1.5),
				vy: -Math.random() * 450 - 62,
				col: [
					"#fff0b1",
					"#eee771",
					"#61f2ff",
					"#ff84b2"
				][i % 4],
				w: 4 + Math.random() * 5
			});
		}
		function won() {
			if (l.k === -1) return comp.victory();
			let full = l.k === end, perfect = q.fish && q.total <= par, points = totalMedals();
			let medal = (id, txt, flag) => "<div class=\"" + (flag ? "" : "dim") + "\"><span class=\"starOn\">" + icon(id) + "</span>" + txt + "</div>";
			let msg = full ? edition ? "Eclipse conquistado! " + nDone() + " de 18 luas e " + points + " de 54 medalhas." : "Você juntou as nove luas e acordou o maior gato do universo. " + points + " de 27 medalhas." : perfect ? "Rota perfeita! Você trouxe a Lua e o peixe em " + q.total + " passos." : "Você usou " + q.total + " passos. " + (q.fish ? "A meta com o peixe é " + par + "." : "O peixe ainda está no telhado.");
			modal("win", "<div class=\"eyebrow\">" + (full ? "O segredo do céu" : "Telhado " + num(l.k + 1) + " / " + num(levels.length)) + "</div><h2>" + (full ? "O céu era um gato!" : perfect ? "Golpe perfeito!" : "Lua no bolso!") + "</h2><p>" + msg + "</p>" + (extra?.unlock() || "") + "<div class=\"badges\">" + medal("moon", "Lua", true) + medal("fish", "Peixe", q.fish) + medal("time", "Meta de " + par, perfect) + "</div><div class=\"pair\"><button id=\"retry\" class=\"plain\">" + icon("reset") + " Repetir</button><button class=\"primary\" id=\"next\">" + (full ? "Ver fases" : "Próxima fase") + "</button></div><button class=\"link duelo\" id=\"duelo\">Desafiar no WhatsApp</button><button class=\"link\" id=\"copy\">Copiar desafio</button><button class=\"link\" id=\"bye\">Início</button><div id=\"copyMsg\" role=\"status\"></div>");
			if ($("equip")) $("equip").onclick = () => extra.equip();
			$("duelo").onclick = () => comp.invite();
			$("retry").onclick = () => start(l.k, true);
			$("next").onclick = () => full ? showLevels() : start(l.k + 1);
			$("bye").onclick = home;
			$("copy").onclick = async () => {
				let s = (edition ? "GATUNO 3.0 • Corrida do eclipse" : "GATUNO • O roubo da Lua") + "\nTelhado " + num(l.k + 1) + " em " + q.total + " passos. " + (q.fish ? "🐈‍⬛ 🐟 🌙" : "🐈‍⬛ 🌙") + "\n" + (perfect ? "Fiz a rota perfeita. Você também consegue?" : "Consegue pegar a Lua e o peixe em " + par + " passos?");
				if (edition) s += "\n" + location.origin + location.pathname;
				try {
					await navigator.clipboard.writeText(s);
					$("copy").textContent = "Copiado!";
				} catch {
					$("copyMsg").style = "white-space:pre-line;user-select:text;margin-top:16px";
					$("copyMsg").textContent = s;
				}
			};
		}
		function onCanvas(e) {
			let r = canvas.getBoundingClientRect();
			return display.at(e.clientX - r.left, e.clientY - r.top);
		}
		function straight(i) {
			let p = H.here(q);
			if (i === p) return [4];
			if (i < 0 || l.s[i] === "#") return [];
			let dx = i % l.w - p % l.w, dy = Math.floor(i / l.w) - Math.floor(p / l.w);
			if (dx * dy !== 0) return [];
			let d = dx ? dx > 0 ? 0 : 1 : dy > 0 ? 2 : 3;
			return Array(Math.max(Math.abs(dx), Math.abs(dy))).fill(d);
		}
		function tap(i) {
			let ds = straight(i);
			if (ds.length) ask(ds);
			else if (i >= 0 && l.s[i] !== "#") {
				let p = H.here(q), mx = i % l.w - p % l.w, my = Math.floor(i / l.w) - Math.floor(p / l.w);
				let a = mx > 0 ? 0 : 1, b = my > 0 ? 2 : 3;
				for (let d of Math.abs(mx) >= Math.abs(my) ? [a, b] : [b, a]) if (!H.check(l, q, H.near(l, p, H.D[d]), H.ticks(q) + 1)) {
					ask([d]);
					return;
				}
				feedback("wall");
			} else feedback("wall");
		}
		canvas.addEventListener("pointerdown", (e) => {
			if (!playing || q.won) return;
			canvas.setPointerCapture(e.pointerId);
			currentTap = {
				x: e.clientX,
				y: e.clientY,
				i: onCanvas(e)
			};
			e.preventDefault();
		});
		canvas.addEventListener("pointerup", (e) => {
			if (!currentTap || !playing || q.won) return;
			let dx = e.clientX - currentTap.x, dy = e.clientY - currentTap.y, i = currentTap.i;
			currentTap = null;
			if (Math.hypot(dx, dy) > maxD()) ask([Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 1 : dy > 0 ? 2 : 3], true);
			else tap(i);
		});
		function maxD() {
			return Math.max(18, display.z * .35);
		}
		canvas.addEventListener("pointercancel", () => currentTap = null);
		canvas.addEventListener("pointermove", (e) => {
			if (e.pointerType !== "mouse" || !playing || q.won || currentTap || !display) return;
			let i = onCanvas(e);
			hot = [];
			let p = H.here(q);
			for (let d of straight(i)) {
				let n = H.near(l, p, H.D[d]);
				if (n < 0 || l.s[n] === "#") break;
				hot.push(n);
				p = n;
			}
		});
		canvas.addEventListener("pointerleave", () => hot = []);
		$("undoBtn").onclick = undo;
		$("waitBtn").onclick = () => ask([4], true);
		$("hintBtn").onclick = hintMe;
		$("resetBtn").onclick = () => start(l.k, true);
		$("levels").onclick = showLevels;
		$("back").onclick = () => l.k === -1 ? comp.menu() : showLevels();
		$("start").onclick = () => start(nDone() === levels.length ? 0 : Math.min(last, maxUnlocked()));
		$("how").onclick = how;
		window.addEventListener("keydown", (e) => {
			if (e.metaKey || e.ctrlKey || e.altKey || $("race")?.open) return;
			let k = e.key.toLowerCase();
			if (mod.open) {
				if (k === "enter" && dialogType === "win" && document.activeElement === mod && $("next")) {
					e.preventDefault();
					$("next").click();
				}
				return;
			}
			if (!playing) {
				if ((k === "enter" || k === " ") && document.activeElement.tagName !== "BUTTON") {
					e.preventDefault();
					$("start").click();
				}
				return;
			}
			if (q.won) return;
			if ((k === " " || k === "enter") && document.activeElement?.tagName === "BUTTON" && !["waitBtn", "undoBtn"].includes(document.activeElement.id)) return;
			let keys = {
				arrowright: 0,
				d: 0,
				arrowleft: 1,
				a: 1,
				arrowdown: 2,
				s: 2,
				arrowup: 3,
				w: 3,
				" ": 4
			};
			if (k in keys) {
				e.preventDefault();
				if (!e.repeat || !queue.length) ask([keys[k]], true);
			} else if (k === "z" || k === "backspace") {
				e.preventDefault();
				undo();
			} else if (k === "h" || k === "?") hintMe();
			else if (k === "r") start(l.k, true);
			else if (k === "escape") {
				if (l.k === -1) comp.menu();
				else showLevels();
			}
		});
		function frame(now) {
			requestAnimationFrame(frame);
			if (!playing || document.hidden) return;
			if (now - lastBg > 600) {
				A.skyline(bg, city.width / dpi, city.height / dpi, reduce ? 0 : now / 1e3);
				lastBg = now;
			}
			if (conf.length) {
				fxc.clearRect(0, 0, fx.width, fx.height);
				for (let p of conf) {
					let t = (now - p.start) * .001;
					fxc.fillStyle = p.col;
					fxc.fillRect(p.x + p.vx * t, p.y + p.vy * t + t * t * 660, p.w, p.w * 1.3 * Math.sin(10 * t));
				}
				if (now - conf[0].start > 2200) {
					conf = [];
					fxc.clearRect(0, 0, fx.width, fx.height);
				}
			}
			if (mod.open) return;
			if (wonDelay && now > wonDelay) {
				wonDelay = 0;
				if (l.k === end) {
					showEnding = now + (reduce ? 1300 : 2980);
					$("blackout").hidden = false;
					play("meow", .72);
				} else won();
			}
			if (showEnding && now > showEnding) {
				$("blackout").hidden = true;
				showEnding = 0;
				won();
			}
			if (task && now >= freeze) {
				q = task.state;
				task = null;
				freeze = 0;
				anim = null;
				dir = 1;
				$("ripple").hidden = true;
				message = "";
				update();
			}
			if (task && now > task.start && $("ripple").hidden) {
				$("ripple").textContent = "ECO " + num(q.rs.length + 1) + " GRAVADO";
				$("ripple").style.color = A.col[task.id];
				$("ripple").hidden = false;
			}
			if (queue.length && now >= nextAt) advance(now);
			if (anim) {
				anim.k = Math.min(1, (now - anim.start) / anim.dur);
				if (anim.k >= 1) anim = null;
			}
			if (message && now >= messageUntil) notice();
			if (burst) {
				burst.frac = Math.max(0, (now - burst.time) / 640);
				if (burst.frac >= 1) burst = null;
			}
			let rewind = task && now > task.start ? {
				color: A.col[task.id],
				at: task.at,
				p: (now - task.start) / (freeze - task.start)
			} : null;
			display = A.drawBoard(c, w, h, l, q, reduce ? 2.36 : now / 1e3, {
				hot,
				hint,
				dir,
				anim,
				burst,
				rewind,
				skin: extra?.skin()
			});
		}
		const comp = league({
			$,
			icon,
			read,
			write,
			setSound,
			play,
			modal,
			head,
			home,
			start,
			close,
			isOpen: () => mod.open ? dialogType : "",
			running: () => playing,
			getStage: () => l,
			say: notice,
			restore: (moves) => {
				for (const d of moves) {
					history.push({
						q,
						dir,
						d
					});
					q = H.move(l, q, d).state;
				}
				comp.finish(q, moves);
				update();
				won();
			}
		});
		const extra = edition?.create({
			$,
			icon,
			read,
			write,
			setSound,
			play,
			modal,
			head,
			close,
			nDone,
			home,
			start,
			reduce
		});
		home();
		comp.init();
		extra?.init();
		requestAnimationFrame(frame);
	}

// arena/chapter.mjs
	const act = [
		["Salto de fé", [
			"##M##",
			"##A##",
			"..F..",
			".###.",
			"a.S^."
		]],
		["Vento a favor", [
			"#M###a",
			"#A###.",
			"...#F.",
			"######",
			"..^#^.",
			"..S..."
		]],
		["Madrugada neon", [
			"a##.FM",
			".##.#A",
			"x##.#y",
			".>#...",
			"S.#..#"
		]],
		["Bonde fantasma", [
			"a..#M##",
			"##.#B##",
			"..S.A.F",
			"o#.#.#.",
			"##.#x#.",
			"b..#..o"
		]],
		["Faísca no cais", [
			"M###a..",
			"B###.#x",
			"...#.#.",
			"#.yS.A.",
			"o##.##F",
			".##.##.",
			"b##.##o"
		]],
		["Escadaria azul", [
			"..o#M##",
			"x###B##",
			"a..#A.F",
			"######.",
			"S.^##.y",
			"#......",
			"b..#o.#"
		]],
		["Contratempo", [
			"##c#..M",
			"##.#x#C",
			"a..B.#.",
			"y###o#.",
			"..S.A.F",
			"##.#.##",
			"o..#b.."
		]],
		["Beco do avesso", [
			"a...#oM",
			"###y##C",
			"b#..A..",
			".#x#.#.",
			"..S#B#F",
			"####.#.",
			"o.^.#.c"
		]],
		["O último eclipse", [
			"c..#M##o",
			"##y#C##.",
			"b.B#...x",
			".#.#A#.#",
			"x#..S.F.",
			".####.#.",
			"o..#^.ya"
		]]
	];
	const levels = [...Heist.defs, ...act];
	const stage = (k) => Heist.stage(k, levels);
	const cats = [
		{
			name: "Gatuno",
			trait: "Mestre dos ecos",
			need: 0
		},
		{
			name: "Neve",
			trait: "Fuga na neblina",
			need: 1
		},
		{
			name: "Faísca",
			trait: "Tigre dos telhados",
			need: 3
		},
		{
			name: "Cosmo",
			trait: "Piloto estelar",
			need: 6
		},
		{
			name: "Majestade",
			trait: "Rainha do eclipse",
			need: 9
		}
	];

// arena/input.mjs
	var InputQueue = class {
		#items = [];
		clear() {
			this.#items.length = 0;
		}
		get length() {
			return this.#items.length;
		}
		add(d, n = 1, keyboard = false) {
			if (!keyboard) this.clear();
			const gesture = Symbol();
			for (let i = 0; i < n && this.length < 8; i++) this.#items.push({
				d,
				gesture
			});
		}
		take() {
			return this.#items.shift();
		}
		stop(gesture) {
			while (this.#items[0]?.gesture === gesture && this.length) this.#items.shift();
		}
	};

// arena/duel.mjs
	init_qrcode();
	const valid = (s) => /^[A-HJ-NP-Z2-9]{6}$/.test(s);
	const base = () => location.origin + location.pathname;
	const invite = (code) => base() + "?sala=" + code;
	const share = (s) => "https://wa.me/?text=" + encodeURIComponent(s);
	const getToken = (code) => {
		try {
			return sessionStorage.getItem("gt-room-" + code);
		} catch {
			return null;
		}
	};
	function drawQR(el, url) {
		const q = qrcode(0, "M");
		q.addData(url, "Byte");
		q.make();
		const n = q.getModuleCount();
		el.width = el.height = (n + 8) * 6;
		const g = el.getContext("2d");
		g.fillStyle = "white";
		g.fillRect(0, 0, el.width, el.height);
		g.fillStyle = "#0b1038";
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) g.fillRect(24 + 6 * j, 24 + 6 * i, 6, 6);
	}
	function duel({ $, icon, skin, portrait, play, setSound, reduce }) {
		const dlg = document.createElement("dialog");
		dlg.id = "race";
		dlg.setAttribute("aria-label", "Duelo ao vivo");
		$("app").appendChild(dlg);
		const controls = `<button class="tool" id="exitRace" aria-label="Sair do duelo">${icon("close")}</button>`;
		let version = 0, token, state = null, page = "", pending = "", timer, busy = false, offset = 0, retry = 0, l, q, moves, seq, turn, dir = 1, grid, feedback = "", until = 0, auto = new InputQueue(), anim = 0, next = 0, clockTick = -1;
		const now = () => Date.now() + offset;
		const self = () => state.players[state.you];
		const enemy = () => state.players[1 - state.you];
		const message = (s, ms = 1800) => {
			feedback = s;
			until = performance.now() + ms;
		};
		const text = (id, s) => {
			if ($(id) && $(id).textContent !== s) $(id).textContent = s;
		};
		function leave() {
			if (state && state.quit == null) post({
				key: token,
				code: state.code,
				op: "quit"
			}).catch(() => {});
			clearTimeout(timer);
			version++;
			busy = false;
			state = null;
			page = "";
			auto.clear();
			pending = "";
			if (location.search.includes("sala=")) history.replaceState(null, "", location.pathname);
			dlg.close();
			dlg.innerHTML = "";
		}
		dlg.addEventListener("cancel", (e) => {
			e.preventDefault();
			leave();
		});
		function paint(name, html) {
			if (page === name) return false;
			page = name;
			dlg.classList.toggle("fullscreen", name.startsWith("race"));
			dlg.innerHTML = html;
			if (!dlg.open) dlg.showModal();
			dlg.scrollTop = 0;
			$("exitRace").onclick = leave;
			return true;
		}
		function form(code = "", err = "") {
			page = "";
			paint("form", `<div class="lounge">
     <div class="cut"><b>GATUNO &nbsp; / &nbsp; 1 × 1</b>${controls}</div>
     <h2>${code ? "Aceita o duelo?" : "Duelo ao vivo"}</h2>
     <div class="vs"><canvas id="one"></canvas><b>VS</b><canvas id="two"></canvas></div>
     <p>Grave os ecos nas patas coloridas.<br>Vence quem pegar o peixe e a Lua primeiro.</p>
     ${code ? "" : "<button class=\"primary wide\" id=\"host\">" + icon("time") + "Criar sala</button>"}
     <form id="connect"><label for="code">${code ? "Código do convite" : "Ou entre com o código de um amigo"}</label>
     <div><input maxlength="6" id="code" value="${code}" placeholder="ABC123" autocapitalize="characters" autocomplete="off" spellcheck="false" required><button class="plain" id="join">Entrar</button></div></form>
     <div id="lobbyNote" role="status"></div>
     ${code ? "<button id=\"another\" class=\"soft\">Criar outra sala</button>" : ""}
   </div>`);
			portrait($("one"), skin());
			portrait($("two"), skin() === 1 ? 0 : 1, -1);
			text("lobbyNote", err);
			if ($("host")) $("host").onclick = () => enter("create", "");
			if ($("another")) $("another").onclick = () => form();
			$("code").oninput = (e) => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
			$("connect").onsubmit = (e) => {
				e.preventDefault();
				const c = $("code").value.toUpperCase();
				if (!valid(c)) return text("lobbyNote", "Confira o código de seis caracteres.");
				enter("join", c);
			};
		}
		async function enter(op, code) {
			if (busy) return;
			const v = ++version;
			busy = true;
			state = null;
			pending = "";
			retry = 0;
			turn = 0;
			seq = 0;
			setSound();
			play("button");
			text("lobbyNote", "Conectando…");
			token = code && getToken(code) || key();
			const sent = Date.now();
			try {
				const data = await post({
					key: token,
					skin: skin(),
					code,
					op
				});
				if (v !== version) return;
				try {
					sessionStorage.setItem("gt-room-" + data.code, token);
				} catch {}
				history.replaceState(null, "", invite(data.code));
				offset = data.now - (sent + Date.now()) / 2;
				busy = false;
				show(data);
				schedule();
			} catch (e) {
				if (v !== version) return;
				busy = false;
				text("lobbyNote", e.status ? e.message : "Não consegui conectar. Confira a internet e tente de novo.");
				if (!e.status && location.hostname === "onecio.github.io") {
					const a = document.createElement("a");
					a.href = server + "/arena.html" + (code ? "?sala=" + code : "");
					a.textContent = "Abrir na conexão alternativa";
					$("lobbyNote").append(document.createElement("br"), a);
				}
			}
		}
		function schedule(wait) {
			clearTimeout(timer);
			if (!state || busy || state.quit != null) return;
			const active = state.start && state.result == null;
			const changed = active && seq > self().seq;
			timer = setTimeout(sync, wait ?? (pending || changed ? 20 : document.hidden ? 2200 : active ? 470 : 1100));
		}
		function action(op) {
			pending = op;
			schedule(0);
		}
		async function sync() {
			if (!state || busy) return;
			const v = version;
			const op = pending || (state.start && state.result == null && seq > self().seq ? "play" : "poll");
			const msg = {
				op,
				key: token,
				round: state.round,
				code: state.code,
				...op === "play" ? {
					seq,
					moves: [...moves]
				} : {}
			};
			busy = true;
			pending = "";
			const sent = Date.now();
			try {
				const data = await post(msg);
				if (v !== version) return;
				if (Date.now() - sent < 1600 && (!state.start || state.start > now())) offset = data.now - (sent + Date.now()) / 2;
				retry = 0;
				busy = false;
				show(data);
				schedule();
			} catch (e) {
				if (v !== version) return;
				busy = false;
				if ([
					400,
					401,
					403,
					410
				].includes(e.status)) {
					state = null;
					history.replaceState(null, "", location.pathname);
					form("", e.message);
					return;
				}
				if (e.status === 422) {
					restore(self());
					message(e.message);
				}
				if (op === "ready" || op === "again") pending = op;
				retry++;
				text("lobbyNote", "Reconectando…");
				schedule(Math.min(5e3, 400 * retry));
			}
		}
		document.addEventListener("visibilitychange", () => {
			if (!document.hidden) schedule(0);
		});
		function show(data) {
			state = data;
			const me = self(), them = enemy(), k = state.round;
			if (data.quit != null && data.result == null) {
				paint("ended", `<div class="lounge"><div class="cut"><b>Sala ${state.code}</b>${controls}</div><h2>Sala encerrada</h2><p>Um jogador saiu do telhado.</p><button class="primary" id="newRoom">Novo duelo</button></div>`);
				$("newRoom").onclick = () => {
					leave();
					form();
				};
				return;
			}
			if (data.result != null) return result();
			if (!them) {
				if (paint("wait", `<div class="lounge"><div class="cut"><b>CHAME UM AMIGO</b>${controls}</div>
       <h2>Seu código</h2><div class="ticket"><canvas id="qr" aria-label="QR Code do convite"></canvas><div><strong>${data.code}</strong><small>Válido por 20 minutos</small></div></div>
       <div class="send"><a href="${share("🐈‍⬛ Uma Lua para dois. Duelo no GATUNO? Entre na sala " + data.code + " e aperte Pronto. " + invite(data.code))}" rel="noopener noreferrer" target="_blank">${icon("wa")}WhatsApp</a>
       <button id="copyRoom" class="plain" aria-label="Copiar link">${icon("copyIcon")}</button></div><div id="copied"></div>
       <div class="pulse" id="lobbyNote" role="status"></div></div>`)) {
					drawQR($("qr"), invite(data.code));
					$("copyRoom").onclick = async () => {
						try {
							await navigator.clipboard.writeText(invite(data.code));
							text("copied", "Link copiado!");
						} catch {
							text("copied", invite(data.code));
						}
					};
				}
				text("lobbyNote", "Aguardando seu rival…");
				return;
			}
			if (!data.start) {
				if (paint("ready", `<div class="lounge"><div class="cut"><b>SALA ${data.code}</b>${controls}</div>
       <h2>Rival na área!</h2><div class="vs"><canvas id="one"></canvas><b>VS</b><canvas id="two"></canvas></div>
       <strong>${cats[me.skin].name} (você) × ${cats[them.skin].name}</strong>
       <p>Pise na pata azul. Quando o tempo voltar, use a seta turquesa para saltar. Leve o peixe até a Lua antes do rival.</p>
       <button class="primary wide" id="ready">Pronto!</button>
       <div id="lobbyNote" role="status"></div></div>`)) {
					portrait($("one"), me.skin);
					portrait($("two"), them.skin, -1);
					play("mau");
					$("ready").onclick = () => {
						$("ready").disabled = true;
						play("lock");
						action("ready");
					};
				}
				$("ready").disabled = me.ready;
				text("ready", me.ready ? "Tudo pronto!" : "Pronto!");
				text("lobbyNote", me.ready ? "Aguardando o outro jogador…" : them.ready ? "Rival pronto. Sua vez!" : "A corrida começa quando ambos confirmarem.");
				return;
			}
			if (turn !== k) {
				turn = k;
				l = stage(data.k);
				restore(me);
				clockTick = -1;
				board();
			}
		}
		function restore(me) {
			q = Heist.init(l);
			moves = [...me.moves];
			seq = me.seq;
			dir = 1;
			next = 0;
			anim = 0;
			auto.clear();
			until = 0;
			for (const d of moves) q = Heist.move(l, q, d).state;
		}
		function result() {
			const draw = state.result === "clock", win = state.result === state.you, ms = state.finish - state.start;
			const me = self(), them = enemy(), time = (ms / 1e3).toFixed(2).replace(".", ",") + " s";
			const outcome = draw ? "Tempo esgotado" : win ? "Lua no bolso!" : "Foi por pouco!";
			const phrase = draw ? "Ninguém levou a Lua em dois minutos." : (win ? "Você venceu" : "Seu rival venceu") + " em " + time + " com " + state.players[state.result].steps + " passos.";
			const url = base();
			if (paint("end" + turn, `<div class="lounge finish"><div class="cut"><b>RODADA ${state.round} &nbsp; / &nbsp; ${stage(state.k).name}</b>${controls}</div>
     <h2>${outcome}</h2><div class="vs"><canvas id="one"></canvas><b>${me.points} × ${them.points}</b><canvas id="two"></canvas></div>
     <strong>Você &nbsp; × &nbsp; Rival</strong><p>${phrase}</p>
     <button class="primary wide" id="again">${icon("reset")}Revanche</button>
     <div id="lobbyNote" role="status"></div>
     <div class="send"><a target="_blank" rel="noopener noreferrer" href="${share("🌙 GATUNO 3.0 — " + (win ? "Roubei a Lua em " + time + "! " : "") + "Placar " + me.points + " × " + them.points + ". Quem me desafia? " + url)}">${icon("wa")}Compartilhar placar</a></div>
     <button id="out" class="soft">Voltar ao início</button></div>`)) {
				portrait($("one"), me.skin);
				portrait($("two"), them.skin, -1);
				play(win ? "coins" : "mau");
				$("again").onclick = () => {
					$("again").disabled = true;
					action("again");
				};
				$("out").onclick = leave;
			}
			const quit = state.quit != null;
			$("again").disabled = me.again || quit;
			text("lobbyNote", quit ? "Sala encerrada." : me.again ? "Esperando a resposta do rival…" : them.again ? "Rival pediu revanche!" : "Nova fase, mesmo placar.");
		}
		function board() {
			paint("race" + turn, `<div class="track">
     <div class="cut"><div><b>RODADA ${turn} &nbsp; / &nbsp; ${state.code}</b><strong>${l.name}</strong></div>
     <time id="raceClock"></time>${controls}</div>
     <div class="scores"><div><canvas id="myCat"></canvas><span>Você · ${self().points}</span><strong id="mine"></strong></div><div><canvas id="otherCat"></canvas><span>Rival · ${enemy().points}</span><strong id="other"></strong></div></div>
     <div id="raceWell"><canvas tabindex="0" role="application" id="liveBoard" aria-label="Use as setas, toque ou deslize para mover"></canvas><strong id="go"></strong></div>
     <div id="raceMsg" role="status"></div>
     <div class="pads"><button id="raceUndo">${icon("undo")}Desfazer</button><button id="raceWait">${icon("pause")}Esperar</button><button id="raceReset">${icon("reset")}Reiniciar</button></div>
   </div>`);
			portrait($("myCat"), self().skin);
			portrait($("otherCat"), enemy().skin, -1);
			const cv = $("liveBoard");
			cv.focus({ preventScroll: true });
			let tap = null;
			cv.onpointerdown = (e) => {
				if (enabled()) {
					tap = [e.clientX, e.clientY];
					cv.setPointerCapture(e.pointerId);
				}
			};
			cv.onpointercancel = () => tap = null;
			cv.onpointerup = (e) => {
				if (!tap || !grid) return;
				const dx = e.clientX - tap[0], dy = e.clientY - tap[1];
				tap = null;
				if (Math.hypot(dx, dy) > Math.max(18, grid.z * .35)) return input(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 1 : dy > 0 ? 2 : 3);
				const r = cv.getBoundingClientRect(), i = grid.at(e.clientX - r.left, e.clientY - r.top);
				if (i < 0 || l.s[i] === "#") return message("Escolha um telhado vizinho.");
				const p = Heist.here(q), x = i % l.w - p % l.w, y = Math.floor(i / l.w) - Math.floor(p / l.w);
				if (x * y) return message("Toque em linha reta ou deslize o dedo.");
				input(x ? x > 0 ? 0 : 1 : y ? y > 0 ? 2 : 3 : 4, Math.max(1, Math.abs(x + y)));
			};
			$("raceUndo").onclick = () => reset(true);
			$("raceWait").onclick = () => input(4);
			$("raceReset").onclick = () => reset(false);
			const v = version;
			function frame(t) {
				if (v !== version || $("liveBoard") !== cv) return;
				requestAnimationFrame(frame);
				const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, c = cv.getContext("2d");
				if (!w || !h) return;
				if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
					cv.width = Math.round(w * d);
					cv.height = Math.round(h * d);
					c.setTransform(d, 0, 0, d, 0, 0);
				}
				if (auto.length && t >= next && enabled()) step(auto.take(), t);
				const them = enemy(), elapsed = now() - state.start, left = Math.max(0, Math.ceil((12e4 - elapsed) / 1e3));
				const remain = Math.ceil(-elapsed / 1e3);
				if (remain >= 0 && clockTick !== remain) {
					play(remain ? "button" : "coins", 1.3);
					clockTick = remain;
				}
				$("go").hidden = elapsed >= 520;
				text("go", remain > 0 ? String(remain) : "Já!");
				text("raceClock", elapsed < 0 ? "2:00" : Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"));
				const stats = (n, f, p) => n + (n === 1 ? " passo · " : " passos · ") + p + "/" + l.pads.length + " " + (f ? "🐟" : "○");
				text("mine", stats(moves.length, q.fish, q.rs.length));
				text("other", stats(them.steps, them.fish, them.paws));
				text("raceMsg", retry ? "Reconectando…" : q.won || !left ? "Confirmando o resultado…" : t < until ? feedback : goal());
				grid = Art.drawBoard(c, w, h, l, q, reduce ? 2 : t * .001, {
					dir,
					skin: self().skin,
					rival: them.pos,
					anim: !reduce && anim && t < anim + 103 ? { k: (t - anim) / 103 } : null
				});
			}
			requestAnimationFrame(frame);
		}
		function goal() {
			if (!q.rs.length && l.k === 9) return "Vá duas casas à esquerda até a pata azul.";
			if (!q.fish && l.k === 9 && Heist.here(q) === l.start) return "Salte na seta à direita e vire à esquerda para pegar o peixe.";
			if (q.rs.length < l.pads.length) return "Grave os ecos nas patas. O círculo rosa mostra o rival.";
			if (!q.fish) return "Pegue o peixe antes da Lua.";
			return "Corra para a Lua! Use Esperar se a trava estiver fechada.";
		}
		function enabled() {
			return state && state.start && now() >= state.start && now() < state.start + 12e4 && state.result == null && !q.won;
		}
		function input(d, n = 1, keyboard = false) {
			if (!enabled()) return;
			auto.add(d, n, keyboard);
			if (performance.now() >= next) step(auto.take(), performance.now());
		}
		function reset(undo) {
			if (!enabled() || !moves.length) return;
			moves = undo ? moves.slice(0, -1) : [];
			q = Heist.init(l);
			auto.clear();
			anim = 0;
			until = 0;
			for (const d of moves) q = Heist.move(l, q, d).state;
			seq++;
			play("button");
			schedule(0);
		}
		function step({ d, gesture }, t) {
			if (moves.length >= 180) {
				auto.clear();
				return message("Limite de passos. Reinicie a rota.");
			}
			const r = Heist.move(l, q, d);
			if (r.error || r.state.won && !r.state.fish) {
				play("bonk");
				auto.clear();
				return message(r.error ? {
					wall: "Sem piso. Tente outra direção.",
					laser: "Feixe vermelho! Espere um turno.",
					early: "Seu eco está a caminho. Use Esperar.",
					soon: "Espere o último eco."
				}[r.error] || "Pise nas patas para abrir as travas." : "Falta o peixe! Volte e pegue-o.");
			}
			if (d < 2) dir = d ? -1 : 1;
			q = r.state;
			moves.push(d);
			seq++;
			anim = t;
			next = t + 117;
			until = 0;
			if (r.save || r.warp) auto.stop(gesture);
			if (r.save) {
				play("rewind", 2.6);
				message("Eco gravado! Você voltou ao início.", 650);
			} else play(r.take ? "fish" : r.warp ? "mau" : d === 4 ? "button" : "step");
			schedule(q.won ? 0 : 35);
		}
		const keys = {
			arrowleft: 1,
			arrowright: 0,
			arrowup: 3,
			arrowdown: 2,
			w: 3,
			a: 1,
			s: 2,
			d: 0,
			" ": 4
		};
		dlg.onkeydown = (e) => {
			if (!page.startsWith("race") || e.ctrlKey || e.metaKey || e.altKey) return;
			const k = e.key.toLowerCase();
			if (k in keys) {
				e.preventDefault();
				if (!e.repeat || !auto.length) input(keys[k], 1, true);
			} else if (k === "z" || k === "r") {
				e.preventDefault();
				reset(k === "z");
			}
		};
		$("live").onclick = () => {
			setSound();
			play("button");
			form();
		};
		const params = new URLSearchParams(location.search), code = params.get("sala")?.toUpperCase();
		if (code && !params.has("d")) {
			if (valid(code)) {
				form(code);
				if (getToken(code)) enter("join", code);
			} else form("", "Este convite é inválido. Confira o código.");
		}
	}

// arena/main.mjs
	function portrait(el, id, dir = 1) {
		const g = el.getContext("2d");
		el.width = 228;
		el.height = 210;
		Art.pen(g);
		Art.cat(114 + dir * 10, 192, 179, 1, dir, null, 0, false, id);
	}
	function create(env) {
		const { $, icon, read, write, setSound, play, modal, head, close, nDone } = env;
		let prior = 0, latest = 0;
		const skin = () => {
			const i = read("skin", 0);
			return Number.isInteger(i) && cats[i]?.need <= nDone() ? i : 0;
		};
		function refresh() {
			const id = skin();
			$("crewName").textContent = cats[id].name;
			$("crewCount").textContent = cats.filter((c) => nDone() >= c.need).length + "/5 gatos";
			portrait($("profile"), id);
		}
		function select(id) {
			write("skin", id);
			play("meow", 1 + id * .12);
			refresh();
		}
		function wardrobe() {
			setSound();
			play("button");
			const count = nDone();
			modal("crew", head("Bando do eclipse") + `<h2>Escolha seu gato</h2><p>Cada nova Lua na história conta. Todos os gatos correm na mesma velocidade.</p>
   <div class="wardrobe">${cats.map(({ name, need, trait }, i) => {
				const locked = count < need;
				return `<button data-cat="${i}" aria-pressed="${i === skin()}" ${locked ? "disabled" : ""}><canvas aria-hidden="true"></canvas><span>${name}<small>${locked ? "Conquiste " + need + (need === 1 ? " Lua" : " luas") : trait}</small></span>${locked ? icon("lock") : i === skin() ? icon("paw") : "Usar"}</button>`;
			}).join("")}</div>`);
			document.querySelectorAll("[data-cat]").forEach((b) => {
				const i = Number(b.dataset.cat);
				portrait(b.querySelector("canvas"), i);
				b.onclick = () => {
					if (nDone() >= cats[i].need) {
						select(i);
						close();
					}
				};
			});
		}
		return {
			skin,
			refresh,
			beforeWin() {
				prior = nDone();
			},
			unlock() {
				latest = cats.findIndex((c) => c.need > prior && c.need <= nDone());
				return latest > 0 ? `<button id="equip">${icon("paw")} ${cats[latest].name} chegou! Usar agora</button>` : "";
			},
			equip() {
				if (latest > 0) {
					select(latest);
					$("equip").textContent = cats[latest].name + " entrou no bando!";
					$("equip").disabled = true;
				}
			},
			init() {
				$("crew").onclick = wardrobe;
				duel({
					...env,
					skin,
					portrait
				});
			}
		};
	}
	mount({
		levels,
		stage,
		create
	});

})();