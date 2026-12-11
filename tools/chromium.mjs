import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
export async function browser(profile=process.env.GPU||'intel') {
  const executablePath=process.env.CHROME_PATH||execFileSync('which',['chromium'],{encoding:'utf8'}).trim()
  const args=['--headless=new','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--disable-background-networking',
    '--disable-dev-shm-usage','--disable-renderer-backgrounding','--no-first-run','--disable-default-apps']
  const env={...process.env}
  if(profile==='cpu')args.push('--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader')
  if(profile==='intel'||profile==='nvidia'||profile==='mixed') {
    const file='/usr/share/vulkan/icd.d/'+(profile==='nvidia'?'nvidia':'intel')+'_icd.json'
    if(existsSync(file))env.VK_DRIVER_FILES=file
    env.__VK_LAYER_NV_optimus=''
    if(profile!=='intel') {
      env.__EGL_VENDOR_LIBRARY_FILENAMES='/usr/share/glvnd/egl_vendor.d/10_nvidia.json'
      env.__NV_PRIME_RENDER_OFFLOAD='1'
    }
    args.push('--enable-features=Vulkan','--use-angle=gl-egl')
  }
  return chromium.launch({executablePath,headless:true,env,args,timeout:15000})
}
