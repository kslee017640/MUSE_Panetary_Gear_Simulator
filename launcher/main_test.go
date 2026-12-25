package main

import (
	"bytes"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"testing"
)

func TestUpdate(t *testing.T) {
	data, err := os.ReadFile("../index.html")
	if err != nil || !valid(data) {
		t.Fatal("source")
	}
	file := filepath.Join(t.TempDir(), "index.html")
	get := func(kind string) ([]byte, error) {
		if kind == meta {
			return []byte(fmt.Sprintf(`{"sha":"%s","size":%d}`, blob(data), len(data))), nil
		}
		if kind != raw {
			t.Fatal(kind)
		}
		return data, nil
	}
	if _, err = update(file, get); err != nil {
		t.Fatal(err)
	}
	if _, err = update(file, func(kind string) ([]byte, error) {
		if kind == raw {
			t.Fatal("unneeded download")
		}
		return get(kind)
	}); err != nil {
		t.Fatal(err)
	}
	old := data
	data = bytes.Replace(old, []byte("<title>"), []byte(" <title>"), 1)
	for _, failure := range []string{"offline", "truncated", "wrong blob", "invalid html"} {
		t.Run(failure, func(t *testing.T) {
			_, err = update(file, func(kind string) ([]byte, error) {
				if failure == "offline" {
					return nil, errors.New("offline")
				}
				if failure == "invalid html" {
					return []byte("bad"), nil
				}
				if kind == meta {
					return get(kind)
				}
				if failure == "truncated" {
					return data[:100], nil
				}
				return append([]byte(" "), old...), nil
			})
			actual, e := os.ReadFile(file)
			if err == nil || e != nil || !bytes.Equal(old, actual) {
				t.Fatal("failed fallback")
			}
		})
	}
	if _, err = update(file, get); err != nil {
		t.Fatal(err)
	}
	actual, e := os.ReadFile(file)
	if e != nil || !bytes.Equal(data, actual) {
		t.Fatal("update")
	}
}
