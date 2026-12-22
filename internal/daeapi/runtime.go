package daeapi

import (
	"context"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

// Runtime 是 /runtime 里面板需要的部分。Traffic 为 nil 表示 dae 没有给出流量计数，不等于零流量。
type Runtime struct {
	State   string
	Traffic *Traffic
}

// Traffic 只含经过 dae 用户态的流量。Total 从 Since 起累计，Rate 是最近一秒的速度（字节每秒）。
type Traffic struct {
	Since       string
	Total, Rate Bytes
}

type Bytes struct {
	Upload   uint64 `json:"upload"`
	Download uint64 `json:"download"`
}

// Outbound 是一个出站进行中的连接数，以及 dae 启动以来的累计字节。
type Outbound struct {
	Name   string `json:"name"`
	Active uint64 `json:"active"`
	Bytes
}

func (c *Client) Runtime(ctx context.Context, settings daeconfig.APISettings) (Runtime, error) {
	var response struct {
		Lifecycle struct {
			State string `json:"state"`
		} `json:"lifecycle"`
		Traffic struct {
			Since *string `json:"counter_since"`
			Bytes struct {
				Upload   uint64 `json:"upload,string"`
				Download uint64 `json:"download,string"`
			} `json:"bytes"`
			Rates struct {
				Upload   uint64 `json:"upload_bytes_per_second,string"`
				Download uint64 `json:"download_bytes_per_second,string"`
			} `json:"rates"`
		} `json:"traffic"`
	}
	if err := c.get(ctx, settings, "/api/v1/runtime", nil, &response); err != nil {
		return Runtime{}, err
	}
	runtime := Runtime{State: response.Lifecycle.State}
	if traffic := response.Traffic; traffic.Since != nil {
		runtime.Traffic = &Traffic{Since: *traffic.Since, Total: Bytes(traffic.Bytes), Rate: Bytes(traffic.Rates)}
	}
	return runtime, nil
}

func (c *Client) Outbounds(ctx context.Context, settings daeconfig.APISettings) ([]Outbound, error) {
	var response struct {
		Outbounds []struct {
			Name     string `json:"name"`
			Active   uint64 `json:"active_connections"`
			Upload   uint64 `json:"upload_bytes,string"`
			Download uint64 `json:"download_bytes,string"`
		} `json:"outbounds"`
	}
	if err := c.get(ctx, settings, "/api/v1/runtime/outbounds", nil, &response); err != nil {
		return nil, err
	}
	outbounds := make([]Outbound, len(response.Outbounds))
	for i, item := range response.Outbounds {
		outbounds[i] = Outbound{Name: item.Name, Active: item.Active, Bytes: Bytes{item.Upload, item.Download}}
	}
	return outbounds, nil
}
