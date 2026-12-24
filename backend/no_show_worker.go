package main

import (
	"context"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/store"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Run the backend and automatic no-show checker
func serveWithNoShows(
	handler http.Handler,
	pool *pgxpool.Pool,
) error {

	listener, err := net.Listen(
		"tcp",
		"127.0.0.1:8080",
	)

	if err != nil {
		return err
	}

	defer listener.Close()

	ctx, stop := signal.NotifyContext(
		context.Background(),
		os.Interrupt,
		syscall.SIGTERM,
	)
	defer stop()

	queueStore := store.NewQueueStore(pool)

	server := &http.Server{
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
	}

	serverError := make(chan error, 1)

	// Start HTTP server
	go func() {
		serverError <- server.Serve(listener)
	}()

	log.Println("Backend running on 127.0.0.1:8080")

	// Check for missed appointments
	checkNoShows := func(startup bool) {
		count, err := queueStore.MarkNoShows(ctx)

		if ctx.Err() != nil {
			return
		}

		if err != nil {
			log.Printf("No-show check failed: %v", err)
			return
		}

		if startup || count > 0 {
			log.Printf(
				"No-show check completed: %d appointments updated",
				count,
			)
		}
	}

	// Check immediately after startup
	checkNoShows(true)

	// Repeat every 30 seconds
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			checkNoShows(false)

		case err := <-serverError:
			return err

		case <-ctx.Done():
			log.Println("Stopping backend...")

			shutdownCtx, cancel := context.WithTimeout(
				context.Background(),
				10*time.Second,
			)
			defer cancel()

			return server.Shutdown(shutdownCtx)
		}
	}
}
