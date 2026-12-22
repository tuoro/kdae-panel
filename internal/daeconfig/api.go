package daeconfig

import (
	"errors"
	"fmt"
	"net"
	"strings"
)

// DefaultAPIListen 是 dae 在 api.listen 未声明时采用的地址。
const DefaultAPIListen = "127.0.0.1:9527"

// APISettings 是 dae 配置里 api 段中面板用得到的字段。
type APISettings struct {
	Enabled                bool
	Listen                 string
	Secret                 string
	AllowAnonymousLoopback bool
}

// configBlock 记录顶层配置段在原文中的位置，供就地修改时保留其余内容。
type configBlock struct {
	bodyStart int // 左花括号之后
	fields    map[string][]configField
}

type configField struct {
	value      string // 去掉引号后的内容
	start, end int    // 值在原文中的范围，含引号
}

func (block configBlock) value(name string) string {
	field, _ := block.first(name)
	return field.value
}

func (block configBlock) first(name string) (configField, bool) {
	fields := block.fields[name]
	if len(fields) == 0 {
		return configField{}, false
	}
	return fields[0], true
}

// API 读取 api 段。found 为假表示这份内容里没有声明。
func API(content string) (settings APISettings, found bool) {
	block, _, found := findBlock(content, "api")
	if !found {
		return APISettings{}, false
	}
	settings = APISettings{
		Enabled:                block.value("enabled") == "true",
		Listen:                 block.value("listen"),
		Secret:                 block.value("secret"),
		AllowAnonymousLoopback: block.value("allow_anonymous_loopback") == "true",
	}
	if settings.Listen == "" {
		settings.Listen = DefaultAPIListen
	}
	return settings, true
}

// BindsInterface 报告 global 段是否绑定了局域网或广域网接口。dae 允许同一文件
// 出现多个 global 段，对切片字段也是追加语义，所以逐段、逐字段检查，任意非空
// 接口即算绑定。
func BindsInterface(content string) bool {
	for offset := 0; offset < len(content); {
		block, next, found := findBlock(content[offset:], "global")
		if !found {
			return false
		}
		for _, name := range []string{"lan_interface", "wan_interface"} {
			for _, field := range block.fields[name] {
				if strings.Trim(field.value, " \t\r\n,") != "" {
					return true
				}
			}
		}
		offset += next
	}
	return false
}

// EnableAPI 返回开启了 api 的配置。没有 api 段时在末尾追加一段，只监听给定的地址；
// 已有时只补缺的字段，用户写过的监听地址、密钥和注释都不动。
func EnableAPI(content, listen, secret string) (string, error) {
	if secret == "" || strings.ContainsAny(secret, "'\"\\, \t\r\n") {
		return "", errors.New("API 密钥含有不能写进配置的字符")
	}
	block, _, found := findBlock(content, "api")
	if !found {
		if content != "" && !strings.HasSuffix(content, "\n") {
			content += "\n"
		}
		return content + fmt.Sprintf(`
# 由 kdae-panel 添加：面板从这里读取连接记录，不再依赖 debug 日志。
api {
    enabled: true
    listen: '%s'
    secret: '%s'
}
`, listen, secret), nil
	}
	settings, _ := API(content)
	insert := ""
	if _, declared := block.first("enabled"); !declared {
		insert += "\n    enabled: true"
	}
	// 没有密钥时 dae 只在"回环监听 + 明确允许匿名"下才肯启动，其余情况必须补上。
	needSecret := settings.Secret == "" && (!settings.AllowAnonymousLoopback || !loopbackListen(settings.Listen))
	secretField, secretDeclared := block.first("secret")
	if needSecret && !secretDeclared {
		insert += fmt.Sprintf("\n    secret: '%s'", secret)
	}
	// 从后往前改，前面的位置不受影响。
	type edit struct {
		start, end int
		text       string
	}
	edits := []edit{{block.bodyStart, block.bodyStart, insert}}
	if field, declared := block.first("enabled"); declared {
		edits = append(edits, edit{field.start, field.end, "true"})
	}
	if needSecret && secretDeclared {
		edits = append(edits, edit{secretField.start, secretField.end, "'" + secret + "'"})
	}
	for len(edits) > 0 {
		last := 0
		for index := range edits {
			if edits[index].start >= edits[last].start {
				last = index
			}
		}
		change := edits[last]
		content = content[:change.start] + change.text + content[change.end:]
		edits = append(edits[:last], edits[last+1:]...)
	}
	return content, nil
}

func loopbackListen(listen string) bool {
	host, _, err := net.SplitHostPort(listen)
	if err != nil {
		return false
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

// Includes 返回顶层 include 段里的路径或通配符，顺序与原文一致。
func Includes(content string) []string {
	var includes []string
	start, found := findTopLevelBlock(content, "include")
	if !found {
		return nil
	}
	for index := start; index < len(content); {
		index = skipBlank(content, index)
		if index >= len(content) || content[index] == '}' {
			break
		}
		value, _, end := readValue(content, index)
		if end <= index {
			index++
			continue
		}
		if value != "" {
			includes = append(includes, value)
		}
		index = end
	}
	return includes
}

func findBlock(content, name string) (configBlock, int, bool) {
	start, found := findTopLevelBlock(content, name)
	if !found {
		return configBlock{}, 0, false
	}
	block := configBlock{bodyStart: start, fields: make(map[string][]configField)}
	for index := start; index < len(content); {
		index = skipBlank(content, index)
		if index >= len(content) || content[index] == '}' {
			return block, index + 1, true
		}
		if !isIdentifierStart(content[index]) {
			index++
			continue
		}
		end := index
		for end < len(content) && isIdentifierPart(content[end]) {
			end++
		}
		fieldName := content[index:end]
		index = skipBlank(content, end)
		if index >= len(content) || content[index] != ':' {
			continue
		}
		index = skipBlank(content, index+1)
		value, valueStart, valueEnd := readValue(content, index)
		if valueEnd <= index {
			continue
		}
		block.fields[fieldName] = append(block.fields[fieldName], configField{value: value, start: valueStart, end: valueEnd})
		index = valueEnd
	}
	// 花括号没有闭合：dae 自己会拒绝这份配置，面板不去猜。
	return configBlock{}, 0, false
}

// findTopLevelBlock 返回顶层 name { 之后的位置。注释、字符串和嵌套段里的同名内容不算。
func findTopLevelBlock(content, name string) (int, bool) {
	depth := 0
	for index := 0; index < len(content); {
		index = skipBlank(content, index)
		if index >= len(content) {
			break
		}
		char := content[index]
		switch {
		case char == '\'' || char == '"':
			index = skipString(content, index)
		case char == '{':
			depth++
			index++
		case char == '}':
			depth = max(depth-1, 0)
			index++
		case isIdentifierStart(char):
			end := index
			for end < len(content) && !isSpace(content[end]) &&
				!strings.ContainsRune("{}:#'\"", rune(content[end])) {
				end++
			}
			if depth == 0 && content[index:end] == name {
				if brace := skipBlank(content, end); brace < len(content) && content[brace] == '{' {
					return brace + 1, true
				}
			}
			index = end
		default:
			index++
		}
	}
	return 0, false
}

// readValue 读取一个值：带引号的字符串，或到空白、逗号、花括号、注释为止的裸值。
func readValue(content string, index int) (value string, start, end int) {
	if index >= len(content) {
		return "", index, index
	}
	if content[index] == '\'' || content[index] == '"' {
		end = skipString(content, index)
		if end-index < 2 {
			return "", index, index
		}
		return content[index+1 : end-1], index, end
	}
	end = index
	for end < len(content) && !isSpace(content[end]) && !strings.ContainsRune("{},#'\"", rune(content[end])) {
		end++
	}
	return content[index:end], index, end
}

// skipBlank 跳过空白与注释。
func skipBlank(content string, index int) int {
	for index < len(content) {
		switch {
		case isSpace(content[index]):
			index++
		case content[index] == '#':
			index = skipUntil(content, index, '\n')
		case strings.HasPrefix(content[index:], "/*"):
			end := strings.Index(content[index+2:], "*/")
			if end < 0 {
				return len(content)
			}
			index += end + 4
		default:
			return index
		}
	}
	return index
}
