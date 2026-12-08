// Edge normals encode a rounded glass lens. This refracts the actual backdrop,
// rather than blurring text or copying a screenshot of the content.
export function glassDisplacement(width: number, height: number, radius: number) {
  const scale = Math.min(1, 512 / Math.max(width, height));
  const w = Math.max(2, Math.ceil(width * scale)), h = Math.max(2, Math.ceil(height * scale));
  const pixels = new Uint8ClampedArray(w * h * 4);
  const r = Math.min(radius, width / 2, height / 2), rim = Math.min(10, Math.min(width, height) / 3);
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const px=(x+.5)/scale-width/2, py=(y+.5)/scale-height/2;
    const qx=Math.abs(px)-width/2+r, qy=Math.abs(py)-height/2+r;
    const ox=Math.max(qx,0), oy=Math.max(qy,0), length=Math.hypot(ox,oy);
    const distance=length+Math.min(Math.max(qx,qy),0)-r;
    // The rim rejoins the unfiltered scene at both ends of its bevel.
    const depth = Math.max(0, Math.min(1, -distance / rim));
    const band = Math.sin(Math.PI * depth) ** 2;
    const nx=length>0?ox/length:qx>qy?1:0, ny=length>0?oy/length:qy>=qx?1:0;
    const i=(y*w+x)*4;
    pixels[i]=128+Math.sign(px)*nx*band*115;
    pixels[i+1]=128+Math.sign(py)*ny*band*115;
    pixels[i+2]=128; pixels[i+3]=255;
  }
  return {width:w,height:h,pixels};
}

