import H from '../game/core.mjs'

// The second act has an independent entry point. Each spring crosses exactly one gap.
export const act = [
 ['Salto de fé', ['##M##','##A##','..F..','.###.','a.S^.']],
 ['Vento a favor', ['#M###a','#A###.','...#F.','######','..^#^.','..S...']],
 ['Madrugada neon', ['a##.FM','.##.#A','x##.#y','.>#...','S.#..#']],
 ['Bonde fantasma', ['a..#M##','##.#B##','..S.A.F','o#.#.#.','##.#x#.','b..#..o']],
 ['Faísca no cais', ['M###a..','B###.#x','...#.#.','#.yS.A.','o##.##F','.##.##.','b##.##o']],
 ['Escadaria azul', ['..o#M##','x###B##','a..#A.F','######.', 'S.^##.y','#......','b..#o.#']],
 ['Contratempo', ['##c#..M','##.#x#C','a..B.#.','y###o#.','..S.A.F','##.#.##','o..#b..']],
 ['Beco do avesso', ['a...#oM','###y##C','b#..A..','.#x#.#.','..S#B#F','####.#.','o.^.#.c']],
 ['O último eclipse', ['c..#M##o','##y#C##.','b.B#...x','.#.#A#.#','x#..S.F.','.####.#.','o..#^.ya']]
]
export const levels=[...H.defs,...act]
export const stage=k=>H.stage(k,levels)
export const maps=[9,10,11,2,12,4,13,14,15,16,17]
export const cats=[
 {name:'Gatuno',trait:'Mestre dos ecos',need:0},
 {name:'Neve',trait:'Fuga na neblina',need:1},
 {name:'Faísca',trait:'Tigre dos telhados',need:3},
 {name:'Cosmo',trait:'Piloto estelar',need:6},
 {name:'Majestade',trait:'Rainha do eclipse',need:9}
]
