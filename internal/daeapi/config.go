package daeapi

import (
	"io"
	"os"
	"path/filepath"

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
	if settings, found := daeconfig.API(entryContent); found {
		return Location{Settings: settings, Path: entryPath}
	}
	// dae 对相对路径一律以入口文件所在目录为准，嵌套的 include 也是。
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
				continue
			}
			for _, path := range matches {
				path = filepath.Clean(path)
				if visited[path] || len(visited) > includeFileLimit {
					continue
				}
				visited[path] = true
				included, err := readLimited(path)
				if err != nil {
					continue
				}
				if settings, found := daeconfig.API(included); found {
					return Location{Settings: settings, Path: path}
				}
				pending = append(pending, included)
			}
		}
	}
	return Location{}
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
