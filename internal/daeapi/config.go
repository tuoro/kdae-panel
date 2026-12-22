package daeapi

import (
	"io"
	"os"
	"path/filepath"
	"strings"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

const (
	includeFileLimit = 64
	includeSizeLimit = 2 << 20
)

// Location 是 api 段的所在。Path 为空表示整份配置都没有声明。
type Location struct {
	Settings daeconfig.APISettings
	Path     string
}

// Locate 在入口配置及它 include 的文件里找 api 段。kdae 允许通过 API 改配置时要求把
// api 段单独放在 api.dae，只看入口会误以为没开。
func Locate(entryPath, entryContent string) Location {
	var location Location
	walkIncludes(entryPath, entryContent, func(path, content string) bool {
		if settings, found := daeconfig.API(content); found {
			location = Location{Settings: settings, Path: path}
			return true
		}
		return false
	})
	return location
}

// GlobalInterfaces 返回入口及 include 文件中是否绑定了 lan_interface / wan_interface。
// 已发现非空接口时可直接确定已绑定；否则 complete 为假表示 include 未读全，不能断定。
func GlobalInterfaces(entryPath, entryContent string) (bound, known bool) {
	_, complete := walkIncludes(entryPath, entryContent, func(path, content string) bool {
		if path != entryPath && !strings.HasSuffix(path, ".dae") {
			return false
		}
		bound = daeconfig.BindsInterface(content)
		return bound
	})
	if bound {
		return true, true
	}
	return false, complete
}

// walkIncludes 按 Locate 原有的广度优先顺序遍历入口及 include 文件，保持访问上限与
// 跳过已访问文件的规则。visit 返回 true 即停止；complete 为假表示有 include 读取失败。
func walkIncludes(entryPath, entryContent string, visit func(path, content string) bool) (stopped, complete bool) {
	if visit(entryPath, entryContent) {
		return true, true
	}
	complete = true
	root := filepath.Dir(entryPath)
	visited := map[string]bool{filepath.Clean(entryPath): true}
	pending := []string{entryContent}
	for len(pending) > 0 {
		content := pending[0]
		pending = pending[1:]
		for _, pattern := range daeconfig.Includes(content) {
			if !filepath.IsAbs(pattern) {
				pattern = filepath.Join(root, pattern)
			}
			matches, err := filepath.Glob(pattern)
			if err != nil {
				complete = false
				continue
			}
			for _, path := range matches {
				path = filepath.Clean(path)
				if visited[path] {
					continue
				}
				if len(visited) > includeFileLimit {
					complete = false
					continue
				}
				visited[path] = true
				included, err := readLimited(path)
				if err != nil {
					complete = false
					continue
				}
				if visit(path, included) {
					return true, complete
				}
				pending = append(pending, included)
			}
		}
	}
	return false, complete
}

func readLimited(path string) (string, error) {
	file, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer func() { _ = file.Close() }()
	content, err := io.ReadAll(io.LimitReader(file, includeSizeLimit))
	return string(content), err
}
