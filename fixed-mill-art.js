// The atlas mills use the western study's two masonry feet and sail sweep.
function polygon(c, colour, points) {
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
  c.closePath();
  c.fill();
}

function rect(c, colour, x, y, w, h) {
  c.fillStyle = colour;
  c.fillRect(x, y, w, h);
}

function tower(c, base) {
  const foot = base - 64;
  polygon(c, '#d1be98', [[8,-89],[49,-89],[64,foot],[64,base],[0,base],[0,foot]]);
  polygon(c, '#ecd4aa', [[9,-85],[31,-85],[26,foot],[3,foot]]);
  polygon(c, '#bcac8b', [[40,-85],[49,-85],[64,foot],[48,foot]]);
  // Short, broken courses leave the sunlit plaster mostly quiet.
  for (const [x,y,w] of [[10,-36,8],[16,-32,10],[38,8,7],[36,12,4],[8,39,9],[5,43,9]]) {
    rect(c, '#c4b493', x, y, w, 2);
  }
  polygon(c, '#908b73', [[0,foot+1],[13,foot-2],[34,foot],[51,foot-3],[64,foot],[64,base],[0,base]]);
  polygon(c, '#a8a287', [[1,foot+2],[27,foot+1],[27,base-2],[1,base-2]]);
  polygon(c, '#7f856f', [[49,foot-1],[63,foot+1],[63,base],[48,base]]);
  for (const [x,y,w] of [[2,8,13],[9,14,12],[34,7,9],[47,14,12],[4,32,8],[51,38,9],[3,52,12],[38,55,11]]) {
    rect(c, '#bbb399', x, foot+y, w, 2);
    rect(c, '#8b8b76', x, foot+y+2, w+2, 2);
  }
  // A recessed opening and a cut-stone arch make the tower's scale visible.
  polygon(c, '#b5a485', [[14,6],[14,-8],[18,-12],[22,-11],[24,-8],[24,6]]);
  polygon(c, '#5c695c', [[16,4],[16,-7],[18,-9],[21,-8],[21,4]]);
  rect(c, '#ecd4aa', 12, 5, 14, 3);
  polygon(c, '#c6b69a', [[17,base],[17,base-34],[20,base-41],[28,base-45],[36,base-43],[42,base-37],[43,base]]);
  polygon(c, '#5d6255', [[22,base],[22,base-33],[25,base-38],[31,base-39],[37,base-34],[38,base]]);
  rect(c, '#7d7962', 23, base-32, 12, 30);
  rect(c, '#a29a7a', 24, base-31, 2, 28);
  rect(c, '#c6ad7f', 32, base-18, 3, 2);
  rect(c, '#a5a18b', 17, base-3, 26, 3);

  polygon(c, '#757a68', [[5,-79],[9,-88],[22,-96],[36,-98],[46,-92],[53,-80],[51,-76],[8,-76]]);
  polygon(c, '#969882', [[7,-81],[11,-88],[23,-95],[31,-95],[27,-82]]);
  polygon(c, '#686f60', [[6,-80],[30,-82],[53,-80],[52,-77],[6,-77]]);
}

function millHouse(c, x, base) {
  c.save();
  c.translate(x, 0);
  const eaves = 71;
  rect(c, '#9f9e81', 0, eaves, 64, base-eaves);
  rect(c, '#c2bc98', 2, eaves, 46, base-eaves);
  rect(c, '#a5a287', 49, eaves, 13, base-eaves);
  rect(c, '#9c9277', 1, eaves, 61, 6);
  rect(c, '#b3a688', 3, eaves+6, 45, 2);
  rect(c, '#8a8771', 0, base-5, 64, 5);
  rect(c, '#837c66', 3, eaves+4, 3, base-eaves-6);
  rect(c, '#8d826b', 47, eaves+4, 3, base-eaves-6);
  rect(c, '#998a70', 6, eaves+25, 41, 3);
  polygon(c, '#998a70', [[7,76],[10,76],[22,95],[18,95]]);
  polygon(c, '#998a70', [[45,76],[48,76],[34,96],[31,96]]);
  // Small upper window under the gable. The lower door follows the foot on both house sizes.
  rect(c, '#696f60', 21, 78, 10, 13);
  rect(c, '#d1bc88', 23, 80, 3, 8);
  rect(c, '#a6afa0', 27, 80, 2, 8);
  rect(c, '#88795f', 19, 91, 14, 2);
  rect(c, '#927f64', 27, base-30, 17, 27);
  rect(c, '#53665e', 29, base-27, 13, 25);
  rect(c, '#748477', 30, base-26, 8, 24);
  rect(c, '#c8ac7e', 37, base-16, 2, 2);
  rect(c, '#d0c2a4', 25, base-3, 20, 3);
  rect(c, '#717c6d', 53, eaves+14, 7, 12);
  rect(c, '#bbbc9e', 54, eaves+15, 3, 8);
  rect(c, '#797865', 52, eaves+26, 9, 2);

  // A short ridge gives the shallow hip a sunward face and a darker return.
  polygon(c, '#a5866e', [[-7,71],[18,48],[32,35],[40,37],[71,71],[69,74],[-6,74]]);
  polygon(c, '#bf9c7a', [[-5,69],[20,46],[31,36],[35,38],[24,69]]);
  polygon(c, '#987964', [[24,69],[35,38],[40,38],[67,69]]);
  for (const [x,y,w] of [[20,48,6],[27,50,6],[12,56,9],[33,58,10],[10,64,10],[45,65,8]]) {
    rect(c, '#ac8c71', x, y, w, 1.5);
  }
  polygon(c, '#d0b08a', [[-6,70],[24,68],[69,70],[68,72],[24,71],[-6,72]]);
  rect(c, '#766f5d', -5, 73, 73, 2);
  c.restore();
}

function sacks(c, centre, base) {
  // Each tied mouth, belly and weighted foot has its own silhouette.
  for (const [offset, rise, scale, lean, cloth] of [
    [-25, -2, .96, -.09, '#c3ad82'], [-4, -4, .88, .10, '#d9c59d'],
    [15, 0, 1.04, -.07, '#c2ab82'], [36, -1, .85, .12, '#d3b890']
  ]) {
    c.save();
    c.translate(centre + offset, base + rise);
    c.transform(scale, 0, lean, scale, 0, 0);
    polygon(c, '#918269', [[-8,0],[-11,-3],[-10,-14],[-6,-23],[-3,-26],[-6,-32],[-1,-30],[4,-33],[5,-29],[2,-25],[7,-20],[11,-10],[10,-3],[7,0]]);
    polygon(c, cloth, [[-8,-2],[-9,-6],[-7,-16],[-4,-23],[0,-25],[5,-21],[8,-15],[8,-7],[5,-3],[-2,-2]]);
    polygon(c, '#b29b76', [[2,-24],[5,-21],[8,-14],[8,-7],[4,-3],[4,-9],[6,-13]]);
    polygon(c, '#e6d1a8', [[-3,-24],[-1,-25],[-4,-16],[-7,-10],[-6,-17]]);
    polygon(c, '#d3bd91', [[-5,-31],[-1,-29],[3,-31],[1,-26],[-2,-27]]);
    rect(c, '#82735b', -4, -26, 8, 2);
    polygon(c, '#989e88', [[-7,-7],[-2,-6],[3,-7],[3,-5],[-2,-4],[-7,-5]]);
    c.restore();
  }
}

function sails(c, time) {
  c.save();
  c.translate(30, -55);
  c.rotate(time/16000);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI/2);
    // The linen bows between lashings. The narrow folds run along the sail.
    polygon(c, '#776e59', [[0,-4],[108,-3],[108,1],[0,5]]);
    polygon(c, '#b29a72', [[3,-3],[106,-3],[106,-1],[4,0]]);
    polygon(c, '#b59d77', [[31,-1],[105,-1],[104,20],[98,22],[83,21],[67,24],[50,22],[35,20]]);
    polygon(c, '#f1dfb7', [[34,0],[103,0],[101,16],[92,18],[74,18],[65,20],[49,19],[37,17]]);
    polygon(c, '#ddc99d', [[36,1],[65,2],[96,1],[70,5],[41,6]]);
    polygon(c, '#e3cba0', [[37,16],[54,16],[71,13],[91,14],[102,11],[101,16],[82,19],[65,21],[49,19],[37,18]]);
    polygon(c, '#c6b692', [[69,1],[71,1],[73,17],[71,18]]);
    for (const x of [35,69,101]) rect(c,'#87795e',x,-3,2,5);
  }
  c.restore();

  c.save();
  c.translate(30, -55);
  polygon(c, '#6d6655', [[-7,-4],[-3,-9],[4,-8],[9,-2],[8,5],[3,9],[-4,8],[-9,2]]);
  polygon(c, '#b09a75', [[-5,-4],[-1,-7],[4,-5],[6,-1],[3,4],[-2,5],[-6,1]]);
  rect(c, '#726e5d', -2, -2, 4, 4);
  c.restore();
}

export function drawAtlasMill(c, s, time = 0) {
  const w = s.w * 32, base = s.h * 32;
  c.save();
  c.translate(s.x*32, s.y*32);
  tower(c, base);
  millHouse(c, w-66, base);
  sacks(c, w/2, base);
  sails(c, time);
  c.restore();
}
