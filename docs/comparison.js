(function() {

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

// arena/comparison.mjs
	const ctx = document.querySelector("canvas").getContext("2d");
	const l = Heist.stage(0);
	let q = Heist.init(l);
	for (const d of [
		1,
		1,
		3
	]) q = Heist.move(l, q, d).state;
	Art.skyline(ctx, 760, 392, 1);
	ctx.save();
	ctx.translate(439, 210);
	ctx.rotate(-.12);
	ctx.translate(-261, -215);
	const layer = document.createElement("canvas");
	layer.width = 522;
	layer.height = 430;
	Art.drawBoard(layer.getContext("2d"), 522, 430, l, q, 2.7, {});
	ctx.drawImage(layer, 0, 0);
	ctx.restore();
	Art.pen(ctx);
	Art.cat(126, 355, 184, 1, 1);
	const report = document.getElementById("report");
	const cards = [...document.querySelectorAll("article")];
	let id = key();
	let volatile = false;
	let updating = false;
	try {
		const prior = localStorage.getItem("gatuno-favorite");
		if (/^[a-f0-9]{32}$/.test(prior)) id = prior;
		else localStorage.setItem("gatuno-favorite", id);
	} catch {
		volatile = true;
	}
	for (const [i, card] of cards.entries()) {
		const copy = card.querySelector(".copy");
		copy.insertAdjacentHTML("beforeend", `<button aria-pressed="false" aria-label="Votar na versão ${i + 1}.0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C-9 7 8 -1 12 7c4-8 21 0 0 14Z"/></svg><span>Minha favorita</span></button><div class="results"><span><i></i></span><b>—</b></div>`);
		copy.querySelector("button").onclick = () => update(i + 1);
	}
	async function update(edition) {
		if (updating) return;
		updating = true;
		for (const el of cards) el.querySelector("button").disabled = true;
		try {
			const { totals, choice } = await post({
				op: "vote",
				key: id,
				edition
			});
			const total = totals.reduce((a, b) => a + b, 0);
			for (const [i, el] of cards.entries()) {
				const picked = choice === i + 1, n = totals[i], fraction = total ? n / total * 100 : 0;
				el.toggleAttribute("data-choice", picked);
				el.querySelector("button").setAttribute("aria-pressed", picked);
				el.querySelector("button span").textContent = picked ? "Minha escolha" : "Minha favorita";
				el.querySelector(".results i").style.width = fraction + "%";
				el.querySelector(".results b").textContent = n + (n === 1 ? " voto" : " votos") + " · " + Math.round(fraction) + "%";
			}
			report.textContent = (choice ? "Você escolheu a " + choice + ".0. " : "") + (total === 0 ? "Seja a primeira pessoa a votar." : total === 1 ? "1 voto registrado." : total + " votos registrados.") + (volatile ? " Seu voto vale nesta sessão." : " Vale um voto por navegador.");
		} catch {
			report.textContent = edition ? "Não foi possível confirmar seu voto. Tente de novo." : "A votação está indisponível agora. As três edições continuam acessíveis.";
		} finally {
			updating = false;
			for (const el of cards) el.querySelector("button").disabled = false;
		}
	}
	update();
	document.addEventListener("visibilitychange", () => {
		if (!document.hidden) update();
	});
	window.addEventListener("pageshow", (e) => {
		if (e.persisted) update();
	});

})();