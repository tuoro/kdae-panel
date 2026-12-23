// @vue/server-renderer 的 .d.ts 引用了 node:stream，但这个仓库不装 @types/node。
// 测试只用 renderToString，不碰流类型；给一个最小的模块声明让类型检查通过。
declare module 'node:stream' {
  export class Writable {}
  export class Readable {}
}
