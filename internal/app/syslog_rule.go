package app

import (
	"context"
	"log/slog"

	"github.com/tuoro/kdae-panel/internal/syslogrule"
)

// syslogRuleTask 在后台补上"dae 日志不进 /var/log/syslog"的规则。
//
// 放在面板启动后而不是安装脚本里：自更新只替换二进制，只有新版面板自己动手，
// 已经装好的机器才能点一下更新就生效。失败不影响面板启动，下次启动再试。
type syslogRuleTask struct {
	cancel context.CancelFunc
	done   chan struct{}
}

func startSyslogRuleTask(cfg Config, logger *slog.Logger) *syslogRuleTask {
	ctx, cancel := context.WithCancel(context.Background())
	task := &syslogRuleTask{cancel: cancel, done: make(chan struct{})}
	go func() {
		defer close(task.done)
		manager, err := syslogrule.New(cfg.DaeBinary, cfg.Systemctl)
		if err != nil {
			logger.Warn("无法限制 dae 写入系统日志文件", "error", err)
			return
		}
		outcome, err := manager.Ensure(ctx)
		switch {
		case ctx.Err() != nil:
		case err != nil:
			logger.Warn("无法限制 dae 写入系统日志文件，dae 开启 debug 时请留意 /var/log/syslog 的大小", "error", err)
		case outcome == syslogrule.OutcomeApplied:
			logger.Info("dae 的日志今后只保留在 journald，不再写入 /var/log/syslog")
		case outcome == syslogrule.OutcomeVolatileJournal:
			logger.Warn("journald 没有保存到磁盘，未限制 dae 写入系统日志文件，dae 开启 debug 时请留意 /var/log/syslog 的大小")
		}
	}()
	return task
}

// Close 取消尚未完成的等待。已经交给 systemd 的任务会自行跑完。
func (task *syslogRuleTask) Close() error {
	task.cancel()
	<-task.done
	return nil
}
