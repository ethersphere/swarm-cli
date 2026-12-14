import { Strings } from 'cafe-utility'
import { execSync } from 'child_process'
import { existsSync, writeFileSync } from 'fs'
import { LeafCommand } from '../../vendor/commander'
import { RootCommand } from './root-command'

const archTable = {
  arm64: 'arm64',
  x64: 'amd64',
}

const platformTable = {
  win32: 'windows',
  darwin: 'darwin',
  linux: 'linux',
}

const beeVersion = 'v2.8.4'

export class Quickstart extends RootCommand implements LeafCommand {
  public readonly name = 'quickstart'

  public readonly description = 'Downloads the Bee binary for the current platform'

  public async run(): Promise<void> {
    super.init()
    const archString = Reflect.get(archTable, process.arch)
    const platformString = Reflect.get(platformTable, process.platform)
    const suffixString = process.platform === 'win32' ? '.exe' : ''

    if (!archString || !platformString) {
      throw Error(`Unsupported system: arch=${process.arch} platform=${process.platform}`)
    }
    const url = `https://github.com/ethersphere/bee/releases/download/${beeVersion}/bee-${platformString}-${archString}${suffixString}`
    this.console.info(`Downloading Bee from ${url}`)
    await fetch(url)
      .then(x => x.arrayBuffer())
      .then(x => writeFileSync(`bee${suffixString}`, Buffer.from(x)))
    this.console.log('Bee downloaded successfully')

    if (process.platform !== 'win32') {
      this.console.info(`Running chmod +x bee to make it executable`)
      execSync('chmod +x bee')
    }

    if (existsSync('bee.yaml')) {
      this.console.log('bee.yaml already exists, done')

      return
    }

    this.console.info('')
    this.console.info('Ultra-light: Limited download capabilities, no funding required.')
    this.console.info('Light: Full functionality; requires xDAI to launch and xBZZ for uploading and retrieving data.')

    const type = await this.console.promptList(['ultra-light', 'light'], 'Select the type of configuration to create')
    const rpcEndpoint = type === 'light' ? 'blockchain-rpc-endpoint: "https://xdai.fairdatasociety.org"\n' : ''
    writeFileSync(
      'bee.yaml',
      `api-addr: 127.0.0.1:1633
${rpcEndpoint}cors-allowed-origins: ["*"]
data-dir: "${process.cwd()}/data-dir"
node-mode: ${type}
mainnet: true
resolver-options: ["https://ethereum-rpc.publicnode.com"]
storage-incentives-enable: false
swap-enable: ${type === 'light' ? 'true' : 'false'}
password: "${Strings.randomAlphanumeric(20)}"
neighborhood-suggester: ""`,
    )

    this.console.info('')
    this.console.log('All set! Start Bee node by running:')
    this.console.info('')
    this.console.log('./bee start --config=bee.yaml')
  }
}
