// Original paths in a shared 300 × 250 coordinate space. One continuous stroke per path.
const ink = "#142b42", mint = "#67eab0", blue = "#90caff", gold = "#ffcc54", red = "#ff8e70", paper = "#fffdf5";
function art(icon) {
    const out = [];
    let part = "";
    function path(d, fill, w = 5) { out.push({ d, fill, w, part }); }
    function dot(x, y, r, fill = paper, w = 5) { path("M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 1 " + r * 2 + " 0a" + r + " " + r + " 0 1 1 -" + r * 2 + " 0Z", fill, w); }
    function box(x, y, w, h, fill = paper, r = 8) {
        path("M" + (x + r) + " " + y + "h" + (w - 2 * r) + "q" + r + " 0 " + r + " " + r + "v" + (h - 2 * r) + "q0 " + r + " -" + r + " " + r + "h-" + (w - 2 * r) + "q-" + r + " 0 -" + r + " -" + r + "v-" + (h - 2 * r) + "q0 -" + r + " " + r + " -" + r + "Z", fill);
    }
    const lines = (...shapes) => shapes.forEach(d => path(d));
    function rays() { lines("M150 16v17", "M60 42l14 14", "M240 42l-14 14", "M29 113h20", "M271 113h-20"); }
    function cloud() { path("M82 158C11 158 28 74 87 86C104 5 215 20 213 95C279 77 280 158 225 158Z", paper); }
    function tick() { path("M104 123l33 34 65-72", undefined, 13); }
    function person(second = false) {
        const skin = second ? "#f5b783" : "#ba7049", shirt = second ? gold : mint;
        if (!second) {
            dot(73, 102, 27, ink);
            dot(99, 94, 30, ink);
            dot(56, 125, 22, ink);
            dot(60, 152, 20, ink);
        }
        path("M38 222V193Q39 155 81 155H100Q139 155 139 196V222Z", shirt);
        path("M79 138V159Q94 187 106 159V135Z", skin);
        part = second ? "b" : "a";
        path("M66 112C66 72 126 73 126 111V129Q125 154 99 154Q76 154 72 134C55 135 55 113 66 115Z", skin, 4);
        path(second ? "M64 115Q44 72 83 72Q102 54 137 81Q140 91 125 98L88 95L75 118Z" : "M64 114Q54 83 88 77Q130 69 129 105Q111 103 103 94Q87 112 74 113V123Z", ink, 3);
        dot(111, 117, 3, ink, 1);
        dot(90, 117, 3, ink, 1);
        if (second) {
            dot(111, 117, 9, "", 3);
            dot(89, 117, 9, "", 3);
            path("M98 116h4", undefined, 3);
        }
        part = second ? "smileB" : "smileA";
        path("M97 136Q104 143 112 135", undefined, 3);
        part = "";
        path("M61 219v-22", undefined, 4);
        if (!second || icon === "Team") {
            part = second ? "waveB" : "waveA";
            path("M109 188Q121 211 139 208Q156 206 159 181L146 176L135 189L126 177", shirt);
            path("M146 176Q137 158 146 162L150 166L154 148Q158 142 161 151L162 160Q174 161 158 181Z", skin, 3);
        }
        else
            path("M115 217v-22", undefined, 4);
        part = "";
    }
    switch (icon) {
        case "Team":
        case "Feedback":
        case "Conversation":
        case "Speech":
        case "Presenter":
        case "Listen": {
            if (icon === "Presenter") {
                box(101, 34, 174, 124);
                box(97, 30, 182, 14, mint, 5);
                box(161, 101, 21, 36, blue, 3);
                box(194, 83, 21, 54, gold, 3);
                box(227, 63, 21, 74, mint, 3);
                path("M159 160L216 85", undefined, 4);
            }
            const pair = ["Team", "Conversation", "Feedback"].includes(icon);
            person();
            if (pair) {
                const start = out.length;
                person(true);
                out.slice(start).forEach(s => s.part = "mirror" + s.part);
                if (icon === "Team") {
                    dot(150, 51, 32, mint);
                    path("M134 50l11 11 22-22", undefined, 6);
                }
                else {
                    path("M98 54V28Q98 16 110 16H192Q204 16 204 28V54Q204 66 192 66H153L130 84V66H110Q98 66 98 54Z", icon === "Conversation" ? blue : gold);
                    if (icon === "Conversation")
                        [128, 151, 174].forEach(x => dot(x, 41, 4, ink, 2));
                    else
                        lines("M121 34h61", "M121 48h35");
                }
            }
            else if (icon === "Speech") {
                path("M137 65Q137 35 167 35H246Q275 35 275 64V99Q275 120 252 120H193L160 139L164 120Q137 118 137 98Z", gold);
                lines("M162 66h84", "M162 88h57");
            }
            else if (icon === "Listen") {
                lines("M144 89q20 17 0 34", "M155 75q36 31 0 62");
                [24, 52, 84, 46, 20].forEach((h, k) => box(193 + k * 17, 104 - h / 2, 9, h, k === 2 ? red : gold, 4));
            }
            break;
        }
        case "Cloud":
        case "Rain":
            if (icon === "Cloud") {
                dot(190, 80, 55, gold);
                lines("M67 183h146", "M117 204h126");
            }
            cloud();
            if (icon === "Rain")
                for (let x = 85; x <= 236; x += 36) {
                    part = "rain" + x;
                    path("M" + x + " 178l-15 " + (x % 72 === 13 ? 27 : 46), undefined, 8);
                }
            break;
        case "Sun":
            rays();
            dot(150, 113, 74, gold);
            lines("M150 196v18", "M74 173l-14 14", "M226 173l14 14", "M96 111q3-35 42-50");
            break;
        case "Water":
            path("M150 18C119 66 72 101 72 149A78 78 0 0 0 228 149C228 105 181 62 150 18Z", blue);
            path("M99 145Q96 182 133 198", undefined, 8);
            dot(235, 65, 21, paper);
            dot(60, 98, 12, mint);
            break;
        case "Ocean":
            dot(186, 101, 60, gold);
            for (let i = 0; i < 3; i++)
                path("M27 " + (102 + 37 * i) + "q31 30 61 0q31 30 62 0q31 30 62 0q31 30 61 0v32q-31 30-61 0q-31 30-62 0q-31 30-62 0q-31 30-61 0Z", [paper, blue, mint][i]);
            break;
        case "Plant":
            path("M149 135Q56 148 47 49Q146 45 149 135Z", mint);
            path("M151 102Q143 17 254 21Q246 111 151 102Z", gold);
            lines("M150 172V101L211 56", "M150 135L88 84");
            path("M86 165H214L199 225H101Z", red);
            box(76, 153, 148, 26, paper);
            break;
        case "Earth":
            dot(150, 124, 102, blue);
            path("M63 78Q84 39 132 26L154 56L125 74L134 95L110 116L83 99L61 107Z", mint);
            path("M104 130L135 136L163 157L126 204L114 178L92 157Z", mint);
            path("M242 84Q260 125 236 172L210 150L188 159L175 114L202 90L195 73L218 64Z", mint);
            break;
        case "Energy":
            box(72, 50, 156, 174, mint, 22);
            box(117, 27, 66, 24, ink, 5);
            path("M166 66L103 145H143L130 207L200 115H159Z", gold);
            break;
        case "Lab":
            path("M118 45V106L54 204Q48 219 67 219H235Q253 219 245 204L182 106V45Z", paper);
            path("M93 145Q121 127 150 145Q182 161 208 145L245 204Q253 219 235 219H67Q48 219 54 204Z", mint);
            box(105, 28, 90, 24, blue);
            dot(127, 179, 11);
            dot(174, 191, 7);
            dot(211, 83, 12, gold);
            dot(242, 38, 8, red);
            break;
        case "Atom":
            dot(150, 125, 21, red);
            for (const a of [0, 60, 120])
                path("M" + (150 - 115 * Math.cos(a * Math.PI / 180)) + " " + (125 - 115 * Math.sin(a * Math.PI / 180)) + "a115 39 " + a + " 1 1 " + 230 * Math.cos(a * Math.PI / 180) + " " + 230 * Math.sin(a * Math.PI / 180) + "a115 39 " + a + " 1 1 " + (-230 * Math.cos(a * Math.PI / 180)) + " " + (-230 * Math.sin(a * Math.PI / 180)));
            dot(91, 26, 10, gold);
            dot(265, 125, 10, blue);
            dot(92, 223, 10, mint);
            break;
        case "Magnet":
            path("M64 41H115V132A35 35 0 0 0 185 132V41H236V132A86 86 0 0 1 64 132Z", red);
            box(64, 41, 51, 41, paper, 3);
            box(185, 41, 51, 41, blue, 3);
            lines("M143 20l-9 27h24l-9 29", "M24 63h18", "M258 63h18");
            break;
        case "Thermometer":
            path("M124 145V48A26 26 0 0 1 176 48V145A46 46 0 1 1 124 145Z", paper);
            dot(150, 181, 26, red, 1);
            path("M150 178V87", undefined, 12);
            lines("M189 50h38", "M189 77h24", "M189 104h38", "M189 131h24");
            break;
        case "Clock":
            dot(150, 126, 101, gold);
            dot(150, 126, 84, paper);
            lines("M150 58v10", "M150 184v10", "M80 126h10", "M210 126h10");
            path("M150 84V126L187 148", undefined, 10);
            dot(150, 126, 9, red);
            break;
        case "Check":
            dot(150, 124, 96, mint);
            tick();
            break;
        case "Question":
            dot(150, 124, 98, gold);
            path("M110 100C110 41 199 46 192 98C186 128 150 117 150 150", undefined, 13);
            dot(150, 181, 8, ink);
            break;
        case "Steps":
            box(36, 157, 76, 58, mint, 4);
            box(112, 111, 76, 104, blue, 4);
            box(188, 62, 76, 153, gold, 4);
            lines("M45 124L161 37", "M126 34L161 37L154 71");
            break;
        case "Compare":
            lines("M150 39V209", "M108 211h84", "M46 76L254 51", "M41 150L78 72L115 150", "M185 126L222 55L259 126");
            path("M31 150H125Q78 224 31 150Z", gold);
            path("M175 126H269Q222 200 175 126Z", mint);
            dot(150, 64, 12);
            break;
        case "Arrow":
            path("M36 201Q41 78 176 78V28L275 115L176 202V152Q84 137 36 201Z", mint);
            path("M97 117Q119 103 161 101");
            break;
        case "Text":
        case "Folder":
        case "Search":
        case "Pencil":
            if (icon === "Folder")
                path("M31 216V48H112L135 73H257V216Z", gold);
            box(65, 27, 166, 188, paper);
            box(89, 54, 71, 19, mint, 3);
            lines("M89 101h116", "M89 126h97", "M89 151h110", "M89 176h54");
            if (icon === "Folder")
                path("M31 216L57 99H279L252 216Z", gold);
            if (icon === "Search") {
                path("M224 172l48 48", undefined, 19);
                dot(186, 137, 57, mint);
                dot(186, 137, 43, paper);
                lines("M159 128q5-18 23-18", "M174 149l9 9 26-29");
            }
            if (icon === "Pencil") {
                path("M150 208L157 169L247 50L280 75L189 194Z", gold);
                path("M247 50L260 32L293 57L280 75Z", red);
                lines("M157 169L189 194", "M170 187L159 201");
            }
            break;
        case "Book":
            path("M24 54Q85 33 150 66Q208 33 276 54V218Q208 194 150 225Q85 194 24 218Z", mint);
            path("M39 35Q92 23 150 55Q208 23 261 35V192Q208 174 150 213Q92 174 39 192Z", paper);
            lines("M150 55V213", "M60 79q39-3 68 12", "M60 109q39-3 68 12", "M60 139q39-3 68 12", "M176 91q29-15 61-12", "M176 121q29-15 61-12");
            path("M200 40V101L216 86L232 101V32Z", red);
            break;
        case "School":
            box(45, 100, 210, 110, gold, 3);
            path("M22 103L150 26L278 103Z", red);
            dot(150, 74, 15);
            box(127, 137, 46, 73, mint, 2);
            box(65, 129, 41, 40, blue, 2);
            box(194, 129, 41, 40, blue, 2);
            lines("M29 211H271", "M150 138V210");
            break;
        case "Idea":
            rays();
            path("M118 178C119 150 83 144 83 101A67 67 0 1 1 217 101C217 144 181 150 182 178Z", gold);
            lines("M140 176L125 104L150 122L175 104L160 176");
            box(121, 179, 58, 38, mint);
            path("M121 198h58");
            break;
        case "Target":
            dot(145, 129, 98, red);
            dot(145, 129, 72);
            dot(145, 129, 48, red);
            dot(145, 129, 21);
            path("M145 129L252 27", undefined, 8);
            path("M210 68L214 38L249 12L247 33L274 31L238 65Z", mint);
            break;
        case "Puzzle":
            path("M59 55H125C87 3 211 3 175 55H241V116C298 77 298 191 241 160V220H170C205 163 91 163 125 220H59V158C111 191 111 80 59 116Z", mint);
            break;
        case "Calculator":
            box(65, 22, 170, 206, blue, 17);
            box(86, 43, 128, 45, paper);
            for (let x = 89; x <= 181; x += 46)
                for (let y = 108; y <= 185; y += 37)
                    box(x, y, 30, 24, x > 160 ? gold : paper, 4);
            break;
        case "Chart":
            box(59, 139, 45, 70, blue, 3);
            box(129, 102, 45, 107, mint, 3);
            box(199, 73, 45, 136, gold, 3);
            lines("M35 36V211H270", "M62 112L118 60L155 75L229 20", "M195 20H229V49");
            break;
        case "Calendar":
            box(43, 45, 214, 170, paper, 15);
            box(43, 43, 214, 49, red);
            lines("M91 24V61", "M209 24V61");
            for (let x = 80; x < 240; x += 47)
                for (let y = 126; y <= 179; y += 48)
                    dot(x, y, 10, x === 174 && y === 126 ? mint : gold, 3);
            break;
        case "Computer":
        case "Video":
            box(38, 35, 224, 157, blue, 14);
            box(54, 50, 192, 125, paper, 5);
            path("M15 192H285L263 214H37Z", mint);
            if (icon === "Video") {
                dot(150, 111, 47, red);
                path("M139 87L175 111L139 135Z", paper);
            }
            else {
                lines("M57 79H243", "M72 65h5", "M89 65h5", "M107 65h5");
                box(74, 96, 66, 56, gold, 3);
                path("M167 98L217 126L196 130L208 152L194 158L183 136L168 153Z", mint);
            }
            break;
        case "Email":
            box(31, 53, 238, 151, paper, 14);
            path("M35 196L149 108L265 196Z", blue);
            path("M32 63L150 151L268 63Q268 53 255 53H44Q32 53 32 63Z", mint);
            dot(241, 56, 33, red);
            path("M241 40v18", undefined, 6);
            dot(241, 71, 2, ink);
            break;
        case "Phone":
            box(88, 18, 124, 215, ink, 18);
            box(98, 31, 104, 171, mint);
            path("M141 216h18", paper, 0);
            dot(150, 216, 4, paper, 1);
            path("M135 75H247V127H179L155 148V127H135Z", paper);
            lines("M152 93h74", "M152 108h46");
            break;
        case "Lock":
            path("M85 109V84A65 63 0 1 1 215 84V109H189V84A39 37 0 1 0 111 84V109Z", blue);
            box(60, 99, 180, 124, gold, 18);
            dot(150, 147, 15, ink);
            path("M150 153v30", undefined, 12);
            break;
        case "Microphone":
            box(104, 21, 92, 145, mint, 46);
            lines("M105 76h29", "M105 101h29", "M195 76h-29", "M195 101h-29", "M77 112A73 77 0 1 0 223 112", "M150 189v35", "M110 224h80");
            break;
        case "Map":
            path("M25 75L111 44L191 75L275 44V185L191 216L111 185L25 216Z", mint);
            lines("M111 44V185", "M191 75V216", "M55 154L94 126L175 163L246 113");
            path("M175 163Q116 106 116 78A59 59 0 0 1 234 78Q234 106 175 163Z", red);
            dot(175, 77, 24);
            break;
        case "Home":
            box(59, 96, 182, 125, paper, 2);
            path("M20 115L150 18L280 115L260 137L150 56L40 137Z", red);
            box(85, 134, 49, 87, mint, 2);
            dot(119, 180, 4, ink, 1);
            box(163, 133, 53, 47, blue, 2);
            lines("M190 134v46", "M163 156h53");
            break;
        case "Heart":
            path("M150 218C120 197 34 140 34 91C34 27 111 9 150 66C187 9 266 27 266 91C266 140 180 197 150 218Z", red);
            path("M17 119H96L117 90L148 161L171 110L188 130H283", undefined, 7);
            break;
        case "Money":
            box(33, 41, 227, 135, mint);
            box(47, 55, 199, 107, paper);
            dot(146, 108, 36, mint);
            dot(78, 108, 8, ink);
            dot(214, 108, 8, ink);
            for (let i = 0; i < 3; i++)
                box(147, 200 - i * 24, 104, 24, gold, 10);
            dot(102, 179, 44, gold);
            dot(102, 179, 28, gold, 3);
            break;
        default: {
            const missing = icon;
            throw Error("No picture for " + missing);
        }
    }
    return out;
}
const cache = new Map();
function prepare(icon) {
    let length = 0;
    const paths = art(icon).map(shape => {
        const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
        node.setAttribute("d", shape.d);
        const len = node.getTotalLength(), start = length;
        length += len + 30;
        return { ...shape, node, len, start, path: new Path2D(shape.d) };
    });
    return { paths, length };
}
export function illustrate(c, icon, progress = 1, time = 0, pen = "Pencil") {
    let group = cache.get(icon);
    if (!group) {
        group = prepare(icon);
        cache.set(icon, group);
    }
    const distance = group.length * progress;
    c.save();
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = ink;
    let tip;
    for (const { path, part, fill, w, len, node, start } of group.paths) {
        if (distance < start)
            break;
        const done = Math.min(len, distance - start);
        c.save();
        if (part?.startsWith("mirror")) {
            c.translate(icon === "Team" ? 320 : 300, 0);
            c.scale(-1, 1);
        }
        const tag = part?.replace("mirror", ""), talking = icon === "Conversation" || icon === "Feedback";
        const active = !talking || ((time % 2800 < 1400) !== !!part?.startsWith("mirror"));
        if (tag?.startsWith("rain") && progress === 1 && time) {
            const delta = 6 * Math.sin(time / 150 + Number(tag.slice(4)));
            c.translate(-delta * .35, delta);
        }
        else if (tag && progress === 1 && time) {
            const wave = tag.startsWith("wave");
            const x = wave ? 118 : 93, y = wave ? 180 : 146;
            c.translate(x, y);
            c.rotate(wave ? .16 * Math.sin(time / 285) : .052 * Math.sin(time / (active ? 240 : 395)));
            c.translate(-x, -y);
            if (tag.startsWith("smile") && active && icon !== "Listen") {
                const open = 1 + .7 * Math.sin(time / 62);
                c.translate(0, 135);
                c.scale(1, open);
                c.translate(0, -135);
            }
        }
        if (fill) {
            c.save();
            c.globalAlpha *= Math.min(1, done / len * 1.4);
            c.fillStyle = fill;
            c.fill(path);
            c.restore();
        }
        if (done < len) {
            c.setLineDash([done, len + 1]);
            tip = node.getPointAtLength(done);
            if (part?.startsWith("mirror"))
                tip.x = (icon === "Team" ? 320 : 300) - tip.x;
        }
        if (w) {
            c.lineWidth = w;
            c.stroke(path);
        }
        c.restore();
    }
    if (tip && progress > 0) {
        c.translate(tip.x, tip.y);
        c.rotate(.55);
        c.lineWidth = 2.5;
        if (pen === "Marker") {
            const barrel = new Path2D("M-4 0L-10-15V-58Q-10-62-5-62H5Q10-62 10-58V-15L4 0Z");
            c.fillStyle = "#e3faf2";
            c.fill(barrel);
            c.stroke(barrel);
            c.fillStyle = "#067764";
            c.fillRect(-9, -55, 18, 28);
            c.fillRect(-7, -17, 14, 5);
            c.fillStyle = "#10283d";
            c.fill(new Path2D("M-4 2L-6-9H6L4-2Z"));
        }
        else {
            c.fillStyle = gold;
            const pencil = new Path2D("M0 0L-7-15V-59H7V-15Z");
            c.fill(pencil);
            c.stroke(pencil);
            c.fillStyle = red;
            c.fillRect(-7, -62, 14, 9);
            c.strokeRect(-7, -62, 14, 9);
            c.stroke(new Path2D("M-7-15H7"));
        }
    }
    c.restore();
}
