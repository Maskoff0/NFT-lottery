--= Error =--
Data: unable to call RPC method abci_query, invalid status code received, 502
Msg Traces:
    0  github.com/gnolang/gno/tm2/pkg/crypto/keys/client/query.go:110 - querying
    1  github.com/gnolang/gno/tm2/pkg/crypto/keys/client/maketx.go:216 - query account
    2  github.com/gnolang/gno/tm2/pkg/crypto/keys/client/maketx.go:362 - broadcast tx
--= /Error =--