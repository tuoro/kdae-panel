package daeapi

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

// Runtime 是 /runtime 里面板需要的部分。流量字段保持可空：
// nil 表示对面没有给出该值，不等于 0。
type Runtime struct {
	State         string
	CounterSince  *string
	UploadBytes   *uint64
	DownloadBytes *uint64
	UploadRate    *uint64
	DownloadRate  *uint64
}

// Outbound 是一个出站的累计计数。字段指针用于保持对 null/缺失的区分；
// active 是 JSON 数字，其余是十进制字符串。
type Outbound struct {
	Name        string  `json:"name"`
	Active      uint64  `json:"active"`
	Connections *uint64 `json:"connections"`
	Upload      *uint64 `json:"upload"`
	Download    *uint64 `json:"download"`
}

// Runtime 读取 dae 的运行状态和用户态流量累计值/最近一秒速率。
func (c *Client) Runtime(ctx context.Context, settings daeconfig.APISettings) (Runtime, error) {
	var response struct {
		Lifecycle struct {
			State string `json:"state"`
		} `json:"lifecycle"`
		Traffic *struct {
			CounterSince *string `json:"counter_since"`
			Bytes        *struct {
				Upload   *string `json:"upload"`
				Download *string `json:"download"`
			} `json:"bytes"`
			Rates *struct {
				Upload   *string `json:"upload_bytes_per_second"`
				Download *string `json:"download_bytes_per_second"`
			} `json:"rates"`
		} `json:"traffic"`
	}
	if err := c.get(ctx, settings, "/api/v1/runtime", nil, &response); err != nil {
		return Runtime{}, err
	}
	result := Runtime{State: response.Lifecycle.State}
	if response.Traffic == nil {
		return result, nil
	}
	result.CounterSince = response.Traffic.CounterSince
	var err error
	if response.Traffic.Bytes != nil {
		if result.UploadBytes, err = parseOptionalUint(response.Traffic.Bytes.Upload); err != nil {
			return Runtime{}, err
		}
		if result.DownloadBytes, err = parseOptionalUint(response.Traffic.Bytes.Download); err != nil {
			return Runtime{}, err
		}
	}
	if response.Traffic.Rates != nil {
		if result.UploadRate, err = parseOptionalUint(response.Traffic.Rates.Upload); err != nil {
			return Runtime{}, err
		}
		if result.DownloadRate, err = parseOptionalUint(response.Traffic.Rates.Download); err != nil {
			return Runtime{}, err
		}
	}
	return result, nil
}

// Outbounds 读取 /runtime/outbounds，按 dae 返回顺序保留全部出站（包括全 0 项）。
func (c *Client) Outbounds(ctx context.Context, settings daeconfig.APISettings) ([]Outbound, error) {
	var response struct {
		Outbounds []struct {
			Name              string          `json:"name"`
			ActiveConnections uint64          `json:"active_connections"`
			TotalConnections  json.RawMessage `json:"total_connections"`
			UploadBytes       json.RawMessage `json:"upload_bytes"`
			DownloadBytes     json.RawMessage `json:"download_bytes"`
		} `json:"outbounds"`
	}
	if err := c.get(ctx, settings, "/api/v1/runtime/outbounds", nil, &response); err != nil {
		return nil, err
	}
	outbounds := make([]Outbound, 0, len(response.Outbounds))
	for _, raw := range response.Outbounds {
		connections, err := parseOptionalUintRaw(raw.TotalConnections)
		if err != nil {
			return nil, err
		}
		upload, err := parseOptionalUintRaw(raw.UploadBytes)
		if err != nil {
			return nil, err
		}
		download, err := parseOptionalUintRaw(raw.DownloadBytes)
		if err != nil {
			return nil, err
		}
		outbounds = append(outbounds, Outbound{
			Name: raw.Name, Active: raw.ActiveConnections,
			Connections: connections, Upload: upload, Download: download,
		})
	}
	return outbounds, nil
}

func parseOptionalUint(value *string) (*uint64, error) {
	if value == nil || *value == "" {
		return nil, nil
	}
	parsed, err := strconv.ParseUint(*value, 10, 64)
	if err != nil {
		return nil, fmt.Errorf("解析 dae 流量计数: %w", err)
	}
	return &parsed, nil
}

func parseOptionalUintRaw(value json.RawMessage) (*uint64, error) {
	if len(value) == 0 || string(value) == "null" {
		return nil, nil
	}
	var text string
	if err := json.Unmarshal(value, &text); err != nil {
		return nil, fmt.Errorf("解析 dae 出站计数: %w", err)
	}
	return parseOptionalUint(&text)
}
