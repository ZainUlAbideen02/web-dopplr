// Four projections of one seeded point cloud. Coordinates are in viewport heights.
const particles = `#version 300 es
precision highp float;
uniform float time, progress, aspect, pixel, intensity;
out vec3 light;
const float tau = 6.2831853;

vec4 seed(uint i) {
  uvec4 h = i * uvec4(1597334677u, 3812015801u, 2798796415u, 1979697957u);
  h = (h ^ (h >> 16)) * 2246822519u;
  h = (h ^ (h >> 13)) * 3266489917u;
  return vec4(h ^ (h >> 16)) / 4294967296.;
}

vec2 polar(float a) { return vec2(cos(a), sin(a)); }

// The third coordinate controls luminosity, including depth and occlusion.
vec3 ring(vec4 s, vec3 dust) {
  float a = tau*s.x + time*.048;
  float strand = floor(s.y*27.)/27.;
  float phase = tau*strand;
  float flow = 5.*a - time*.52 + 1.4*sin(3.*a + time*.26);
  float w = .024*sin(3.*a+time*.35) + .012*cos(7.*a-time*.51);
  w += .008*cos(15.*a+phase+time*.74) + .004*sin(29.*a-time+phase);
  w += .028*sin(flow+phase)+.014*cos(8.*a-phase*2.+time*.42);
  // Bright filament cores travel through a wider spray of loose particles.
  if (s.z < .26) w = .023*sin(3.*a+time*.35) + .022*sin(flow+phase*.04)
    + .016*sin(8.*a-time*.45+floor(s.y*5.)*1.25)+.006*cos(28.*a+time) + .002*sin(77.*a-time);
  float width = .002+pow(s.z, 6.)*.15;
  float r = 1.+w + dust.x*width;
  vec2 size = vec2(min(aspect*.537,.508),min(.417,.32+aspect*.14));
  vec2 xy = r*size*polar(a) - vec2(0.,.024);
  return vec3(xy, (.23 + 1.16*pow(1.-s.z,1.6))*(.76+.24*cos(flow+phase)));
}

vec3 helix(vec4 s, vec3 dust) {
  float y = s.x*1.22-.61;
  float a = y*7.8 + time*.48;
  float strand = s.y>.5 ? 1. : -1.;
  bool bridge = s.z>.84;
  if (bridge) {
    y = floor(y*42.)/42. + dust.y*.0012;
    a = y*7.8 + time*.48;
    strand = s.y*2.-1.;
  }
  float depth = strand*cos(a);
  float scale = min(aspect*.27,.17);
  float scatter = .04 + pow(s.w,5.)*.29;
  float x = strand*sin(a)+dust.x*scatter + .024*sin(61.*y+tau*s.z+time);
  return vec3(scale*x, y+dust.z*scatter*.065, (bridge ? .39 : .61)*(1.+.63*depth));
}

vec3 surface(vec4 s, vec3 dust) {
  float x = (s.x-.5)*aspect*1.45;
  float z = floor(s.y*170.)/170.;
  float d = length(vec2(x,z*.8));
  float swell = .023*sin(d*26.-time*1.55)+.011*sin(x*37.+z*15.+time);
  swell += .009*cos(d*53.-time*1.8) + .006*sin(x*85.-z*36.+time*.86);
  float y = -.195 - .14*x*x - z*z*.34 + swell*(.54+.67*z);
  y += dust.x*(.001+.032*pow(s.z,8.));
  return vec3(x*(1.+z*.32),y,.11+1.37*pow(1.-z,5.));
}

vec3 tunnel(vec4 s, vec3 dust, float flight) {
  float z = fract(s.y + flight*.86 + time*.026);
  float r = .09/(1.03-z)+.008*dust.z;
  vec2 xy = r*polar(tau*s.x+z*.95+time*.1);
  return vec3(xy, .16 + z*.88);
}

vec3 spiral(vec4 s, vec3 dust) {
  float span = min(.74,aspect*.68);
  float r = pow(s.x,1.35);
  float a = 6.4*r + floor(s.y*3.)*tau/3. - time*(.095+.26*(1.-r));
  a += dust.y*(.032+.99*pow(s.z,2.8));
  vec2 xy = r*polar(a);
  xy.y = xy.y*.22 + dust.x*(.006+.072*pow(s.z,3.))*(1.-r*.65);
  xy.y += .034*xy.x;
  return vec3(span*xy - vec2(0.,.02), .15+.53*pow(1.-r,2.));
}

void main() {
  uint id = uint(gl_VertexID)+1u;
  vec4 s = seed(id), n = seed(id+1048576u);
  vec3 dust = (n.xyz + seed(id+2097152u).xyz + seed(id+3145728u).xyz - 1.5)*1.75;
  vec3 point;
  float tone;
  if (s.w < .031) {
    // Distant stars stay in place through all four scenes.
    point = vec3((s.x-.5)*aspect,s.y-.5,.09+.15*sin(time*.5+n.z*tau));
    tone = n.y;
  } else if (progress < 1.) {
    float f = smoothstep(.06,.9,progress);
    vec3 start = ring(s,dust);
    start.xy *= 1.+.96*f;
    point = mix(start,helix(s,dust),f);
    point.xy += .21*sin(f*3.14159)*dust.xy;
    tone = smoothstep(-.25,.25,point.x+.58*point.y+.07*dust.x);
  } else if (progress < 2.) {
    float f = smoothstep(1.15,1.88,progress);
    point = mix(helix(s,dust),surface(s,dust),f);
    point.y += sin(f*3.14159)*(.092*dust.x+.16*sin(s.y*6.));
    tone = smoothstep(-.19,.19,point.x+.03*dust.y);
  } else {
    float f = smoothstep(2.13,2.5,progress);
    float g = smoothstep(2.52,2.92,progress);
    point = mix(surface(s,dust),tunnel(s,dust,f),f);
    point = mix(point,spiral(s,dust),g);
    tone = smoothstep(-.24,.24,point.x+.05*dust.z+g*(.17-length(point.xy)));
  }
  float sparkle = pow(n.w,12.);
  float twinkle = .78+.22*sin(time*(.72+2.*n.x)+tau*n.y);
  // A silver midpoint separates the cool and warm ends of the signal.
  vec3 silver = vec3(.76,.84,.9);
  light = mix(vec3(.11,.55,.97), silver, smoothstep(0.,.46,tone));
  light = mix(light, vec3(1.,.42,.12), smoothstep(.62,1.,tone));
  light *= max(0.,point.z)*twinkle*(.5+2.5*sparkle)*intensity;
  gl_Position = vec4(2.*point.x/aspect,2.*point.y,0.,1.);
  gl_PointSize = max(2.,pixel*(2.6+sparkle*2.4));
}`;

const speck = `#version 300 es
precision highp float;
in vec3 light;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord - .5;
  float d = dot(p,p);
  color = vec4(light*(exp(-36.*d)+.07*exp(-9.*d)),1.);
}`;

const screen = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv*2.-1.,0.,1.);
}`;

// Lower mip levels spread the glow without blurring away individual specks.
const glow = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D field;
out vec4 color;
void main() {
  vec3 c = textureLod(field,uv,0.).rgb;
  c += .58*textureLod(field,uv,2.).rgb + .69*textureLod(field,uv,4.).rgb;
  c += .85*textureLod(field,uv,5.5).rgb + 1.1*textureLod(field,uv,7.).rgb;
  vec3 ink = vec3(8.,11.,14.)/255.;
  color = vec4(ink + (1.-ink)*(1.-exp(-c*1.84)),1.);
}`;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const result = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(result, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(result);
  if (!gl.getProgramParameter(result, gl.LINK_STATUS)) {
    gl.deleteProgram(result);
    throw new Error("Particle renderer unavailable");
  }
  return result;
}

export function createSignalField(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: false, antialias: false, depth: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;
  const points = program(gl, particles, speck);
  const bloom = program(gl, screen, glow);
  const frame = gl.createFramebuffer();
  const texture = gl.createTexture();
  const location = (name: string) => gl.getUniformLocation(points, name);
  const time = location("time"), position = location("progress");
  const aspect = location("aspect"), pixel = location("pixel"), intensity = location("intensity");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.blendFunc(gl.ONE, gl.ONE);
  let count = 0;

  return {
    resize(width: number, height: number) {
      // ResizeObserver can repeat an unchanged size. Avoid reallocating the
      // framebuffer and its mip chain unless the drawing dimensions changed.
      if (count && canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      count = Math.min(64000, Math.max(18000, Math.round(width * height / 20)));
      gl.viewport(0, 0, width, height);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error("Particle buffer unavailable");
      }
      gl.useProgram(points);
      gl.uniform1f(aspect, width / height);
      gl.uniform1f(pixel, Math.max(.78, height / 920));
      gl.uniform1f(intensity, 80000 / count * Math.min(1., width / height));
    },
    draw(progress: number, seconds: number) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.useProgram(points);
      gl.uniform1f(time, seconds);
      gl.uniform1f(position, progress);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(bloom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteFramebuffer(frame);
      gl.deleteTexture(texture);
      gl.deleteProgram(points);
      gl.deleteProgram(bloom);
    },
  };
}
