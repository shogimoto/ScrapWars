import { DriveMixer } from './drive-model.js'

class ScrapDriveProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.mixer = new DriveMixer(sampleRate)
    this.port.onmessage = ({ data }) => this.mixer.update(data)
  }
  process(inputs, outputs) {
    this.mixer.process(outputs[0][0], outputs[0][1])
    return true
  }
}
registerProcessor('scrap-drive', ScrapDriveProcessor)
