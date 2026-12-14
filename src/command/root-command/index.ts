import { ActReference, Bee, BeeOptions, Reference } from '@ethersphere/bee-js'
import { Optional } from 'cafe-utility'
import { ExternalOption, Sourcemap, Utils } from '../../../vendor/commander'
import PackageJson from '../../../package.json'
import { printCurlCommand } from '../../curl'
import { checkForUpdates, getLatestVersionCheck } from '../../service/version_checker'
import { parseHeaders } from '../../utils'
import { warningText } from '../../utils/text'
import { ConfigOption } from '../../utils/types/config-option'
import { CONFIG_OPTIONS, CommandConfig } from './command-config'
import { CommandLog, VerbosityLevel } from './command-log'

export class RootCommand {
  @ExternalOption('bee-api-url')
  public beeApiUrl!: string

  @ExternalOption('config-folder')
  public configFolder!: string

  @ExternalOption('config-file')
  public configFile!: string

  @ExternalOption('verbosity')
  public verbosity!: VerbosityLevel

  @ExternalOption('verbose')
  public verbose!: boolean

  @ExternalOption('quiet')
  public quiet!: boolean

  @ExternalOption('curl')
  public curl!: boolean

  @ExternalOption('header')
  public header!: string[]

  @ExternalOption('yes')
  public yes!: boolean

  public bee!: Bee

  public console!: CommandLog

  public readonly appName = 'swarm-cli'

  public commandConfig!: CommandConfig

  private sourcemap!: Sourcemap

  /**
   * Resulting reference of the command for reflection (e.g. in tests)
   */
  public result: Optional<Reference | ActReference> = Optional.empty()

  protected init(): void {
    this.commandConfig = new CommandConfig(this.appName, this.console, this.configFile, this.configFolder)
    this.sourcemap = Utils.getSourcemap()

    CONFIG_OPTIONS.forEach((option: ConfigOption) => {
      this.maybeSetFromConfig(option)
    })

    const beeOptions: BeeOptions = {}

    if (this.curl) {
      beeOptions.onRequest = printCurlCommand
    }

    if (this.header.length) {
      beeOptions.headers = parseHeaders(this.header)
    }
    this.bee = new Bee(this.beeApiUrl, beeOptions)
    this.verbosity = VerbosityLevel.Normal

    if (this.quiet) {
      this.verbosity = VerbosityLevel.Quiet
    } else if (this.verbose) {
      this.verbosity = VerbosityLevel.Verbose
    }
    this.console = new CommandLog(this.verbosity)

    if (!this.quiet) {
      const latestVersionCheck = getLatestVersionCheck(this.commandConfig)

      if (latestVersionCheck === null) {
        // fire-and-forget: a version check must not block CLI startup; it swallows its own errors
        void checkForUpdates(this.commandConfig)
      } else if (latestVersionCheck.latestVersion !== PackageJson.version) {
        this.console.log(
          warningText(
            `A new version of swarm-cli is available: ${latestVersionCheck.latestVersion}. You are using version ${PackageJson.version}. Please update to get the latest features and fixes.`,
          ),
        )
      }
    }
  }

  private maybeSetFromConfig(option: ConfigOption): void {
    if (this.sourcemap[option.optionKey] === 'default') {
      const value = this.commandConfig.config[option.propertyKey]

      if (value !== undefined) {
        this[option.propertyKey] = value
      }
    }
  }
}
