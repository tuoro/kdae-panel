package app

import (
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daeconn"
	"github.com/tuoro/kdae-panel/internal/host"
)

type connectionBucket struct {
	At    time.Time `json:"at"`
	Count int       `json:"count"`
}

type connectionFacet struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Count int    `json:"count"`
	Note  string `json:"note,omitempty"`
}

type connectionFacets struct {
	Clients []connectionFacet `json:"clients"`
	Targets []connectionFacet `json:"targets"`
}

type connectionsSummary struct {
	WindowEvents      int  `json:"windowEvents"`
	WindowClients     int  `json:"windowClients"`
	WindowTargets     int  `json:"windowTargets"`
	ActiveConnections *int `json:"activeConnections,omitempty"`
}

type connectionEntry struct {
	ID           string     `json:"id"`
	State        string     `json:"state,omitempty"`
	At           time.Time  `json:"at"`
	EndedAt      *time.Time `json:"endedAt,omitempty"`
	Network      string     `json:"network"`
	Client       string     `json:"client"`
	Host         string     `json:"host,omitempty"`
	Port         uint16     `json:"port,omitempty"`
	Address      string     `json:"address,omitempty"`
	Group        string     `json:"group,omitempty"`
	Node         string     `json:"node,omitempty"`
	Process      string     `json:"process,omitempty"`
	Upload       *uint64    `json:"upload,omitempty"`
	Download     *uint64    `json:"download,omitempty"`
	UploadRate   *uint64    `json:"uploadRate,omitempty"`
	DownloadRate *uint64    `json:"downloadRate,omitempty"`
}

type connectionsResponse struct {
	ServiceRunning   bool               `json:"serviceRunning"`
	Source           string             `json:"source"`
	NativeAPI        nativeAPIStatus    `json:"nativeApi"`
	LogsOK           bool               `json:"logsOk"`
	LogLevel         string             `json:"logLevel,omitempty"`
	RequiredLogLevel string             `json:"requiredLogLevel"`
	InterfaceBound   *bool              `json:"interfaceBound,omitempty"`
	Dropped          int                `json:"dropped,omitempty"`
	Truncated        bool               `json:"truncated,omitempty"`
	Rate             *daeapi.Bytes      `json:"rate,omitempty"`
	Summary          connectionsSummary `json:"summary"`
	Series           []connectionBucket `json:"series,omitempty"`
	SeriesSince      *time.Time         `json:"seriesSince,omitempty"`
	Facets           connectionFacets   `json:"facets"`
	Groups           []string           `json:"groups"`
	Entries          []connectionEntry  `json:"entries,omitempty"`
	Matched          int                `json:"matched"`
	Selected         *connectionEntry   `json:"selected,omitempty"`
}

type connectionFilter struct {
	state, text, group, client, target string
}

func connectionFilterOf(query url.Values) connectionFilter {
	return connectionFilter{
		state:  query.Get("state"),
		text:   strings.TrimSpace(query.Get("q")),
		group:  query.Get("group"),
		client: query.Get("client"),
		target: query.Get("target"),
	}
}

func (filter connectionFilter) matches(event daeconn.Event) bool {
	if filter.state == daeconn.StateActive || filter.state == daeconn.StateClosed {
		if event.State != "" {
			if filter.state == daeconn.StateActive && event.State != daeconn.StateActive {
				return false
			}
			if filter.state == daeconn.StateClosed && event.State == daeconn.StateActive {
				return false
			}
		}
	}
	entry := connectionEntryOf(event)
	if filter.text != "" {
		needle := strings.ToLower(filter.text)
		found := false
		for _, value := range []string{entry.Host, entry.Address, entry.Client, entry.Group, entry.Node, entry.Process} {
			if strings.Contains(strings.ToLower(value), needle) {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}
	if filter.group != "" && entry.Group != filter.group {
		return false
	}
	if filter.client != "" && entry.Client != normalizeConnectionHost(filter.client) {
		return false
	}
	if filter.target != "" && normalizeConnectionHost(entry.Host) != normalizeConnectionHost(filter.target) {
		return false
	}
	return true
}

func normalizeConnectionHost(value string) string {
	value = strings.TrimSpace(value)
	if host, _, err := net.SplitHostPort(value); err == nil {
		value = host
	}
	value = strings.TrimSuffix(strings.ToLower(strings.Trim(value, "[]")), ".")
	if address, err := netip.ParseAddr(value); err == nil {
		return address.Unmap().String()
	}
	return value
}

func clientHost(value string) string {
	value = strings.TrimSpace(value)
	if value == "" {
		return ""
	}
	if address, err := netip.ParseAddrPort(value); err == nil {
		return address.Addr().Unmap().String()
	}
	if address, err := netip.ParseAddr(strings.Trim(value, "[]")); err == nil {
		return address.Unmap().String()
	}
	if host, _, err := net.SplitHostPort(value); err == nil {
		if address, parseErr := netip.ParseAddr(strings.Trim(host, "[]")); parseErr == nil {
			return address.Unmap().String()
		}
		return strings.Trim(host, "[]")
	}
	return strings.Trim(value, "[]")
}

func connectionTarget(event daeconn.Event) (host string, port uint16, address string, ok bool) {
	for _, raw := range []string{event.DstAddr, event.Target} {
		if parsed, err := netip.ParseAddrPort(raw); err == nil {
			addr := parsed.Addr().Unmap()
			port = parsed.Port()
			address = netip.AddrPortFrom(addr, port).String()
			host = addr.String()
			if event.Sniffed != "" {
				host = normalizeConnectionHost(event.Sniffed)
			}
			return host, port, address, true
		}
	}
	for _, raw := range []string{event.Target, event.DstAddr} {
		hostPart, portPart, err := net.SplitHostPort(raw)
		if err != nil {
			continue
		}
		parsedPort, parseErr := strconv.ParseUint(portPart, 10, 16)
		if parseErr != nil {
			continue
		}
		port = uint16(parsedPort)
		host = normalizeConnectionHost(hostPart)
		if event.Sniffed != "" {
			host = normalizeConnectionHost(event.Sniffed)
		}
		if addr, addrErr := netip.ParseAddr(strings.Trim(hostPart, "[]")); addrErr == nil {
			address = netip.AddrPortFrom(addr.Unmap(), port).String()
		}
		return host, port, address, true
	}
	return "", 0, "", false
}

func connectionEntryOf(event daeconn.Event) connectionEntry {
	entry := connectionEntry{
		ID:           event.Key(),
		State:        event.State,
		At:           event.Timestamp,
		EndedAt:      event.EndedAt,
		Network:      strings.TrimRight(strings.ToLower(event.Network), "46"),
		Client:       clientHost(event.Src),
		Group:        event.Outbound,
		Node:         event.Dialer,
		Process:      event.Pname,
		Upload:       copyUint64(event.UploadBytes),
		Download:     copyUint64(event.DownloadBytes),
		UploadRate:   copyUint64(event.UploadRate),
		DownloadRate: copyUint64(event.DownloadRate),
	}
	if host, port, address, ok := connectionTarget(event); ok {
		entry.Host, entry.Port, entry.Address = host, port, address
	}
	return entry
}

func connectionEventsSince(events []daeconn.Event, cutoff time.Time) []daeconn.Event {
	filtered := make([]daeconn.Event, 0, len(events))
	for _, event := range events {
		if event.State == daeconn.StateActive {
			filtered = append(filtered, event)
			continue
		}
		ended := event.Timestamp
		if event.EndedAt != nil && !event.EndedAt.IsZero() {
			ended = *event.EndedAt
		}
		if !ended.Before(cutoff) {
			filtered = append(filtered, event)
		}
	}
	return filtered
}

func connectionMAC(value string) string {
	hardware, err := net.ParseMAC(strings.TrimSpace(value))
	if err != nil || len(hardware) == 0 || hardware[0]&1 != 0 {
		return ""
	}
	for _, octet := range hardware {
		if octet != 0 {
			return hardware.String()
		}
	}
	return ""
}

func connectionFacetOf(entry connectionEntry, event daeconn.Event, target bool) (string, string, string) {
	if target {
		if entry.Host == "" {
			return "", "", ""
		}
		host := normalizeConnectionHost(entry.Host)
		return host, host, ""
	}
	if entry.Client == "" {
		return "", "", ""
	}
	if mac := connectionMAC(event.Mac); mac != "" {
		return "mac:" + mac, entry.Client, mac
	}
	return "ip:" + strings.ToLower(entry.Client), entry.Client, ""
}

func countConnectionFacets(events []daeconn.Event, target bool) []connectionFacet {
	counts := make(map[string]*connectionFacet)
	for _, event := range events {
		entry := connectionEntryOf(event)
		id, label, note := connectionFacetOf(entry, event, target)
		if id == "" || label == "" {
			continue
		}
		facet, exists := counts[id]
		if !exists {
			facet = &connectionFacet{ID: id, Label: label, Note: note}
			counts[id] = facet
		}
		facet.Count++
	}
	facets := make([]connectionFacet, 0, len(counts))
	for _, facet := range counts {
		facets = append(facets, *facet)
	}
	sort.Slice(facets, func(left, right int) bool {
		if facets[left].Count != facets[right].Count {
			return facets[left].Count > facets[right].Count
		}
		return facets[left].Label < facets[right].Label
	})
	if len(facets) > 5 {
		facets = facets[:5]
	}
	return facets
}

func buildConnectionFacets(events []daeconn.Event) (connectionFacets, int, int) {
	clientCounts := make(map[string]bool)
	targetCounts := make(map[string]bool)
	for _, event := range events {
		entry := connectionEntryOf(event)
		if id, _, _ := connectionFacetOf(entry, event, false); id != "" {
			clientCounts[id] = true
		}
		if host := normalizeConnectionHost(entry.Host); host != "" {
			targetCounts[host] = true
		}
	}
	return connectionFacets{
		Clients: countConnectionFacets(events, false),
		Targets: countConnectionFacets(events, true),
	}, len(clientCounts), len(targetCounts)
}

func buildConnectionGroups(events []daeconn.Event) []string {
	seen := make(map[string]bool)
	for _, event := range events {
		if event.Outbound != "" {
			seen[event.Outbound] = true
		}
	}
	groups := make([]string, 0, len(seen))
	for group := range seen {
		groups = append(groups, group)
	}
	sort.Strings(groups)
	return groups
}

func connectionLimit(request *http.Request) (int, error) {
	raw := request.URL.Query().Get("limit")
	if raw == "" {
		return 0, nil
	}
	limit, err := strconv.Atoi(raw)
	if err != nil || limit < 1 || limit > connectionsMaxEntries {
		return 0, &apiError{http.StatusBadRequest, "invalid_connection_limit", "连接条数必须是 1 到 2000 之间的整数"}
	}
	return limit, nil
}

func connectionBucketCount(request *http.Request) (int, error) {
	raw := request.URL.Query().Get("buckets")
	if raw == "" {
		return 0, nil
	}
	buckets, err := strconv.Atoi(raw)
	if err != nil || buckets < 1 || buckets > connectionsMaxBuckets {
		return 0, &apiError{http.StatusBadRequest, "invalid_connection_buckets", "曲线桶数必须是 1 到 240 之间的整数"}
	}
	return buckets, nil
}

func sortConnectionEvents(events []daeconn.Event, sortOrder, source, state string) {
	if source == connectionSourceAPI && state == daeconn.StateClosed {
		sort.SliceStable(events, func(left, right int) bool {
			a, b := events[left].Timestamp, events[right].Timestamp
			if events[left].EndedAt != nil {
				a = *events[left].EndedAt
			}
			if events[right].EndedAt != nil {
				b = *events[right].EndedAt
			}
			if !a.Equal(b) {
				return a.After(b)
			}
			return events[left].Timestamp.After(events[right].Timestamp)
		})
		return
	}
	value := func(event daeconn.Event) (uint64, bool) {
		switch sortOrder {
		case "speed":
			if event.UploadRate == nil || event.DownloadRate == nil {
				return 0, false
			}
			return *event.UploadRate + *event.DownloadRate, true
		case "traffic":
			if event.UploadBytes == nil || event.DownloadBytes == nil {
				return 0, false
			}
			return *event.UploadBytes + *event.DownloadBytes, true
		default:
			return 0, true
		}
	}
	sort.SliceStable(events, func(left, right int) bool {
		if sortOrder == "recent" {
			if !events[left].Timestamp.Equal(events[right].Timestamp) {
				return events[left].Timestamp.After(events[right].Timestamp)
			}
			return events[left].Key() < events[right].Key()
		}
		a, aKnown := value(events[left])
		b, bKnown := value(events[right])
		if aKnown != bKnown {
			return aKnown
		}
		if aKnown && a != b {
			return a > b
		}
		if !events[left].Timestamp.Equal(events[right].Timestamp) {
			return events[left].Timestamp.After(events[right].Timestamp)
		}
		return events[left].Key() < events[right].Key()
	})
}

func (tracker *connectionTracker) handleList(writer http.ResponseWriter, request *http.Request) {
	if tracker.host == nil {
		writeAPIError(writer, http.StatusServiceUnavailable, "host_service_unavailable", "主机服务管理尚未初始化")
		return
	}
	limit, err := connectionLimit(request)
	if err != nil {
		writeDaeRouteError(writer, err)
		return
	}
	buckets, err := connectionBucketCount(request)
	if err != nil {
		writeDaeRouteError(writer, err)
		return
	}
	query := request.URL.Query()
	sortOrder := query.Get("sort")
	if sortOrder == "" {
		sortOrder = "recent"
	}
	if sortOrder != "recent" && sortOrder != "speed" && sortOrder != "traffic" {
		writeAPIError(writer, http.StatusBadRequest, "invalid_connection_sort", "连接排序方式无效")
		return
	}
	filter := connectionFilterOf(query)
	if filter.state != "" && filter.state != daeconn.StateActive && filter.state != daeconn.StateClosed {
		writeAPIError(writer, http.StatusBadRequest, "invalid_connection_state", "连接状态必须是 active 或 closed")
		return
	}

	var status host.Status
	statusOK := false
	if latest, statusErr := tracker.host.Status(request.Context()); statusErr == nil {
		status, statusOK = latest, true
	}
	requiredLogLevel := tracker.connectionLogLevel(request.Context(), status.MainPID)
	current := tracker.refresh(request.Context())
	if !current.nativeAPI.Enabled {
		current.nativeAPI.Supported = tracker.nativeSupported(request.Context(), status.MainPID)
	}

	merged, _ := tracker.store.Merge(nil)
	now := time.Now().UTC()
	cutoff := now.Add(-connectionsWindow)
	windowed := connectionEventsSince(merged, cutoff)
	matching := make([]daeconn.Event, 0, len(windowed))
	for _, event := range windowed {
		if filter.matches(event) {
			matching = append(matching, event)
		}
	}
	matched := len(matching)
	var entries []connectionEntry
	if limit > 0 {
		sortConnectionEvents(matching, sortOrder, current.source, filter.state)
		if len(matching) > limit {
			matching = matching[:limit]
		}
		entries = make([]connectionEntry, 0, len(matching))
		for _, event := range matching {
			entries = append(entries, connectionEntryOf(event))
		}
	}
	var selected *connectionEntry
	if id := query.Get("id"); id != "" {
		for _, event := range merged {
			if event.Key() == id {
				entry := connectionEntryOf(event)
				selected = &entry
				break
			}
		}
	}

	facets, clientCount, targetCount := buildConnectionFacets(windowed)
	groups := buildConnectionGroups(windowed)
	var series []connectionBucket
	var seriesSince *time.Time
	if buckets > 0 {
		series = buildConnectionSeries(tracker.accepted.Count, now, connectionsWindow, buckets)
		if !current.coverage.IsZero() {
			since := current.coverage
			seriesSince = &since
		}
	}
	windowEvents := tracker.accepted.Count(cutoff, now)
	dropped := tracker.dropped.Count(cutoff, now)
	evicted := tracker.store.EvictedThrough()
	storeTruncated := !evicted.IsZero() && !evicted.Before(cutoff)
	logLevel := ""
	var interfaceBound *bool
	if tracker.configuration != nil {
		if document, configErr := tracker.configuration.Read(request.Context()); configErr == nil {
			logLevel = daeconfig.LogLevel(document.Content)
			if bound, known := daeapi.GlobalInterfaces(document.Path, document.Content); known {
				interfaceBound = &bound
			}
		}
	}
	summary := connectionsSummary{WindowEvents: windowEvents, WindowClients: clientCount, WindowTargets: targetCount}
	if current.source == connectionSourceAPI {
		total := current.activeTotal
		summary.ActiveConnections = &total
	}
	writeJSON(writer, http.StatusOK, connectionsResponse{
		ServiceRunning: statusOK && status.MainPID > 0, Source: current.source, NativeAPI: current.nativeAPI,
		LogsOK: current.logsOK, LogLevel: logLevel, RequiredLogLevel: requiredLogLevel, InterfaceBound: interfaceBound,
		Dropped: dropped, Truncated: storeTruncated || current.activeTruncated, Rate: current.rate,
		Summary: summary, Series: series, SeriesSince: seriesSince, Facets: facets, Groups: groups,
		Entries: entries, Matched: matched, Selected: selected,
	})
}

func (tracker *connectionTracker) handleDisconnectOne(writer http.ResponseWriter, request *http.Request) {
	daeRouteHandler(tracker.configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		id := request.PathValue("id")
		if id == "" {
			writeAPIError(writer, http.StatusBadRequest, "invalid_connection_id", "请指定要断开的连接")
			return nil
		}
		if err := tracker.native.CloseConnection(request.Context(), settings, id); err != nil {
			return err
		}
		tracker.refreshNow(request.Context())
		writer.WriteHeader(http.StatusNoContent)
		return nil
	})(writer, request)
}

func (tracker *connectionTracker) handleDisconnectMatching(writer http.ResponseWriter, request *http.Request) {
	daeRouteHandler(tracker.configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		filter := connectionFilterOf(request.URL.Query())
		if filter.state == daeconn.StateClosed {
			writer.WriteHeader(http.StatusNoContent)
			return nil
		}
		current := tracker.refresh(request.Context())
		if current.source != connectionSourceAPI {
			writer.WriteHeader(http.StatusNoContent)
			return nil
		}
		merged, _ := tracker.store.Merge(nil)
		ids := make([]string, 0)
		for _, event := range merged {
			if event.State == daeconn.StateActive && filter.matches(event) {
				ids = append(ids, event.Key())
			}
		}
		for _, id := range ids {
			if err := tracker.native.CloseConnection(request.Context(), settings, id); err != nil {
				return err
			}
		}
		tracker.refreshNow(request.Context())
		writer.WriteHeader(http.StatusNoContent)
		return nil
	})(writer, request)
}
