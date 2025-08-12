import { useConnection, useWallet } from "@solana/wallet-adapter-react"
import { useState } from 'react'
import { Keypair, Transaction, SystemProgram } from "@solana/web3.js"
import { getMintLen, ExtensionType, LENGTH_SIZE, TYPE_SIZE, TOKEN_2022_PROGRAM_ID, createInitializeMetadataPointerInstruction, createInitializeMintInstruction, getAssociatedTokenAddressSync, createAssociatedTokenAccountInstruction, createMintToInstruction } from "@solana/spl-token"
import { createInitializeInstruction, pack } from "@solana/spl-token-metadata"
import axios from "axios"

export default function TokenLaunchpad({mintAddress, setMintAddress, isMinted, setIsMinted}) {

    const wallet = useWallet()

    const [name, setName] = useState("")

    const [symbol, setSymbol] = useState("")

    const [url, setUrl] = useState("")

    const [uri, setUri] = useState("")

    const [mintKP, setMintKP] = useState(null)

    const { connection } = useConnection()

    async function createToken() {

        let metadata = {name: name, symbol: symbol, image: url}

        let pinata_uri

        try {

            const {data} = await axios.post('http://localhost:3000/uri', metadata)

            pinata_uri = data.uri

            setUri(pinata_uri)
        
        } catch(err) {

            console.log(err)

            alert("Error in creating the pinata uri. Please try again!")

            return
        }

        const mintKeypair = Keypair.generate()

        const mintLen = getMintLen([ExtensionType.MetadataPointer])

        metadata = {mint: mintKeypair.publicKey, name: name, symbol: symbol, uri: pinata_uri, additionalMetadata: []}

        const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length

        const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen)

        const transaction = new Transaction().add(

            SystemProgram.createAccount({

                fromPubkey: wallet.publicKey,
                newAccountPubkey: mintKeypair.publicKey,
                space: mintLen,
                lamports,
                programId: TOKEN_2022_PROGRAM_ID

            }),

            createInitializeMetadataPointerInstruction(mintKeypair.publicKey, wallet.publicKey, mintKeypair.publicKey, TOKEN_2022_PROGRAM_ID),

            createInitializeMintInstruction(mintKeypair.publicKey, 9, wallet.publicKey, null, TOKEN_2022_PROGRAM_ID),

            createInitializeInstruction({

                programId: TOKEN_2022_PROGRAM_ID,
                mint: mintKeypair.publicKey,
                metadata: mintKeypair.publicKey,
                name: metadata.name,
                symbol: metadata.symbol,
                uri: metadata.uri,
                mintAuthority: wallet.publicKey,
                updateAuthority: wallet.publicKey
            })

        )

        transaction.feePayer = wallet.publicKey
        
        transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash

        transaction.partialSign(mintKeypair)

        try {

            await wallet.sendTransaction(transaction, connection)
        
        } catch(err) {

            alert("Transaction failed, please try again!")

            return
        }

        setMintAddress(mintKeypair.publicKey.toBase58())

        setMintKP(mintKeypair)

    }

    async function mintTokens() {

        const associatedTokenAddress = getAssociatedTokenAddressSync(mintKP.publicKey, wallet.publicKey, false, TOKEN_2022_PROGRAM_ID)

        const transaction = new Transaction().add(

            createAssociatedTokenAccountInstruction(wallet.publicKey, associatedTokenAddress, wallet.publicKey, mintKP.publicKey, TOKEN_2022_PROGRAM_ID)

        )

        try {

            await wallet.sendTransaction(transaction, connection)
        
        } catch(err) {

            console.log(err)

            alert("Error in creating associated token account.")

            return
        }

        const tx = new Transaction().add(

            createMintToInstruction(mintKP.publicKey, associatedTokenAddress, wallet.publicKey, 1000000000, [], TOKEN_2022_PROGRAM_ID)
        )

        try {

            await wallet.sendTransaction(tx, connection)


        } catch(err) {

            alert("Error in minting the tokens, please try again!")

            return
        }

        setIsMinted(true)
    }

    function takeBack() {

        setName("")

        setSymbol("")

        setUrl("")

        setUri("")

        setMintAddress("")

        setIsMinted(false)

        setMintKP(null)
    }

    return (

        <div>

            {mintAddress === "" && <div>

                <h1>Token Launchpad</h1>

                <input style = {{width: 300}} type="text" placeholder="Your token name: " onChange={(e) => setName(e.target.value)}></input>

                <br></br>

                <input style={{width: 300}} type="text" placeholder="Your token symbol:" onChange={(e) => setSymbol(e.target.value)}></input>

                <br></br>

                <input style={{width: 300}} type="text" placeholder="Your token image url:" onChange={(e) => setUrl(e.target.value)}></input>

                <br></br>

                <button onClick={createToken} disabled={!wallet.connected || name === "" || symbol === "" || url === ""} title="Connect your wallet and enter token details">Create your token!</button>

                </div>
            }

            {mintAddress !== "" && !isMinted && <div>

                <div>Your token has been minted at address: {mintAddress}</div>

                <div>Your Pinata metadata uri is: {uri}</div>

                <button onClick={mintTokens}>Mint your tokens!</button>
                
            </div>}


            {isMinted && <div>

                <div>Tokens have been minted to your wallet address! Please check.</div>

                <button onClick={takeBack}>Create more tokens!</button>    
                
            </div>}

        </div>
    )
}