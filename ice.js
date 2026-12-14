// Iced matcha, close up: an original WebGL fragment shader.
// Rounded ice cubes drift in milky matcha, with darker liquid caught along
// their edges, glossy highlights, froth and bubbles. Falls back to a still image.

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uSeed;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32+uSeed); return fract(p.x*p.y); }
vec2 hash2(vec2 p){ float n = hash(p); return vec2(n, hash(p+n)); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }

// rounded box SDF
float sdBox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }

vec3 liquid(vec2 p, float t){
  vec2 q = vec2(fbm(p*1.3 + vec2(0., t*.03)), fbm(p*1.3 + vec2(5.2, -t*.025)));
  float n = fbm(p*1.6 + q*1.8 + t*.02);
  vec3 deep  = vec3(.36,.45,.12);
  vec3 mid   = vec3(.52,.61,.20);
  vec3 milky = vec3(.68,.74,.38);
  vec3 c = mix(deep, mid, smoothstep(.25,.6,n));
  c = mix(c, milky, smoothstep(.55,.85,n) * .85);
  // fine matcha particles
  c *= .93 + .1*noise(p*40.);
  return c;
}

float cubeSD(vec2 p, vec2 center, float a, vec2 sz){
  vec2 d = p - center; d = mat2(cos(a),-sin(a),sin(a),cos(a)) * d; return sdBox(d, sz, .13);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5*uRes) / uRes.y;
  float t = uTime;
  vec2 m = (uMouse - .5) * .06;
  vec2 p = uv * 2.3 + m + vec2(t*.010, t*.005);

  vec2 cell = floor(p);
  float best = 1e3, second = 1e3; vec2 bc = vec2(0.); float ba = 0.; vec2 bs = vec2(.4); vec2 bh = vec2(0.);
  float topH = -2., tsd = 0., ta = 0.; vec2 tc = vec2(0.), ts = vec2(.4), th = vec2(0.);
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){
    vec2 c = cell + vec2(float(i), float(j));
    vec2 h = hash2(c);
    vec2 center = c + .5 + (h-.5)*.22 + .04*vec2(sin(t*.3+h.x*6.), cos(t*.25+h.y*6.));
    float a = (h.x-.5)*1.1 + .04*sin(t*.2+h.y*4.);
    vec2 sz = vec2(.40 + .05*h.y, .37 + .06*h.x);
    float sd = cubeSD(p, center, a, sz);
    if(sd < best){ second = best; best = sd; bc = center; ba = a; bs = sz; bh = h; }
    else if(sd < second){ second = sd; }
    // when cubes overlap, the one with the higher priority sits on top
    if(sd < 0. && h.y > topH){ topH = h.y; tsd = sd; tc = center; ta = a; ts = sz; th = h; }
  }
  if(topH > -1.){ best = tsd; bc = tc; ba = ta; bs = ts; bh = th; }
  // local coords in the nearest cube
  vec2 ld = p - bc; ld = mat2(cos(ba),-sin(ba),sin(ba),cos(ba)) * ld; vec2 local = ld / bs;
  // surface normal from the SDF (for bevel lighting)
  vec2 e = vec2(.004, 0.);
  vec2 g = normalize(vec2(cubeSD(p+e.xy,bc,ba,bs)-cubeSD(p-e.xy,bc,ba,bs), cubeSD(p+e.yx,bc,ba,bs)-cubeSD(p-e.yx,bc,ba,bs)) + 1e-5);
  vec2 L = normalize(vec2(-.6, .8));

  vec3 liq = liquid(p, t);
  vec3 col;
  if(best < 0.){
    // clear ice: you look down into darker matcha, with a lighter film on top
    vec3 behind = liquid(p*1.05 + local*.22 + 3.7, t);
    vec3 deepIce = behind * vec3(.52,.62,.42);
    float film = smoothstep(.35,.8, fbm(p*2.6 + bh*9. + t*.03));
    col = mix(deepIce, behind*1.02, film*.75);
    // inner facet lines: ice refracts the edges back in
    float inner = smoothstep(.05,.0, abs(best + .16)) * .35 + smoothstep(.04,.0, abs(best + .32)) * .18;
    col = mix(col, col*.6, inner);
    // bevel lighting
    float bevel = smoothstep(-.10, 0., best);
    float lit = dot(g, L);
    col = mix(col, col*.45, bevel * max(-lit,0.) * .9);
    col += vec3(.35,.38,.25) * bevel * max(lit,0.) * .5;
    // dark line where liquid meets ice
    col = mix(col, vec3(.12,.17,.04), smoothstep(-.025,0.,best)*.8);
    // sharp wet glints along the lit rounded edge and on the film
    float gl = smoothstep(.66,.70, fbm(p*9. + bh*13.)) * bevel * max(lit,0.);
    float gl2 = smoothstep(.80,.815, fbm(p*6.5 + bh*7. + 1.3)) * (1.-bevel) * .45;
    col = mix(col, vec3(.93,.96,.86), clamp(gl*.9 + gl2*.35, 0., .55));
  } else {
    col = liq;
    // the gap between cubes is deeper and darker
    float gap = smoothstep(.0,.10, best);
    col = mix(col*.72, col, gap);
    // wet meniscus rim lit from the light side
    float rim = smoothstep(.025,.0,best);
    col += vec3(.8,.86,.6) * rim * (.35 + .5*max(dot(-g,L),0.));
    // froth where liquid pools between two cubes
    float pool = smoothstep(.18,.02, second) * smoothstep(.0,.02, best);
    float froth = smoothstep(.55,.72, fbm(p*9. + t*.04));
    col = mix(col, vec3(.70,.77,.45), froth*pool*.7);
  }

  // bubbles: small, glossy, mostly near edges
  vec2 bp = p*9.;
  vec2 bcell = floor(bp);
  vec2 bhh = hash2(bcell + 17.);
  vec2 bo = bp - bcell - .5 - (bhh-.5)*.5;
  float br = .08 + .14*bhh.x;
  float near = smoothstep(.12,.0, abs(best));
  float bub = smoothstep(br, br-.04, length(bo)) * step(.6, bhh.y) * near;
  col = mix(col, col*1.15 + .04, bub*.7);
  col += vec3(1.) * smoothstep(.05,.0, length(bo - vec2(-br*.35, br*.35))) * bub * .8;

  float v = smoothstep(1.4, .3, length(uv));
  col *= mix(.7, 1.04, v);
  col = pow(col, vec3(.97));
  gl_FragColor = vec4(col, 1.);
}`;

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;

export function icedMatcha(canvas, { still = false, seed = 0, speed = 1 } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: still });
  if (!gl) { canvas.classList.add('no-gl'); return null; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'uRes'), uTime = gl.getUniformLocation(prog, 'uTime');
  const uMouse = gl.getUniformLocation(prog, 'uMouse'), uSeed = gl.getUniformLocation(prog, 'uSeed');
  gl.uniform1f(uSeed, seed);
  let mouse = [0.5, 0.5], target = [0.5, 0.5];
  addEventListener('pointermove', (e) => { target = [e.clientX / innerWidth, 1 - e.clientY / innerHeight]; }, { passive: true });

  const dpr = Math.min(devicePixelRatio || 1, still ? 2 : 1.5);
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  const start = performance.now() - seed * 9000;
  const draw = () => {
    mouse = [mouse[0] + (target[0] - mouse[0]) * 0.04, mouse[1] + (target[1] - mouse[1]) * 0.04];
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, ((performance.now() - start) / 1000) * speed);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  if (still || reduced) { draw(); return { draw }; }
  (function loop() { if (visible) draw(); requestAnimationFrame(loop); })();
  return { draw };
}
