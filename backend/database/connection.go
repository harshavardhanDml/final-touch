package database

import (
	"context"
	"errors"
	"fmt"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func Connect() (*pgxpool.Pool, error) {
	// Load local environment configuration
	if err := godotenv.Load(); err != nil &&
		!errors.Is(err, os.ErrNotExist) {
		return nil, errors.New("unable to load .env configuration")
	}

	// Validate required settings
	required := []string{
		"PGHOST",
		"PGPORT",
		"PGUSER",
		"PGPASSWORD",
		"PGDATABASE",
		"PGSSLMODE",
	}

	for _, key := range required {
		if os.Getenv(key) == "" {
			return nil, fmt.Errorf(
				"missing database setting: %s", key,
			)
		}
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	// Create PostgreSQL connection pool
	pool, err := pgxpool.New(ctx, "")
	if err != nil {
		return nil, fmt.Errorf(
			"unable to create database pool: %w", err,
		)
	}

	// Verify the database connection
	if err := pool.Ping(ctx); err != nil {
		pool.Close()

		return nil, fmt.Errorf(
			"database connection failed: %w", err,
		)
	}

	return pool, nil
}
