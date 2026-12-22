package app

import (
	"context"
	"errors"

	"github.com/tuoro/kdae-panel/internal/configstore"
	"github.com/tuoro/kdae-panel/internal/daeapi"
)

// readDaeAPIConfig 是读取 dae 配置并定位 api 段的唯一入口。
func readDaeAPIConfig(ctx context.Context, configuration configReader) (configstore.Document, daeapi.Location, error) {
	if configuration == nil {
		return configstore.Document{}, daeapi.Location{}, errors.New("配置服务尚未初始化")
	}
	document, err := configuration.Read(ctx)
	if err != nil {
		return configstore.Document{}, daeapi.Location{}, err
	}
	return document, daeapi.Locate(document.Path, document.Content), nil
}
