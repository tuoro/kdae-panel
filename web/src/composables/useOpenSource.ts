import { useRouter } from 'vue-router'

/** 去配置文件原文的指定行；DNS 设置、订阅、手动节点共用。 */
export function useOpenSource() {
  const router = useRouter()
  return (line: number) => router.push({ path: '/config', hash: `#L${line}` })
}
